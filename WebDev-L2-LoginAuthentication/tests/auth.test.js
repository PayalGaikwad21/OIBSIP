const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../server');

/**
 * In-memory MySQL mock pool that verifies parameterized queries
 * and simulates the `users` table for isolated automated testing.
 */
function createMockPool() {
  const users = [];
  const recordedQueries = [];
  let nextId = 1;

  return {
    users,
    recordedQueries,
    async execute(sql, params = []) {
      recordedQueries.push({ sql, params });

      if (sql.startsWith('SELECT id FROM users WHERE email = ?')) {
        const [email] = params;
        const found = users.filter((u) => u.email === email).map((u) => ({ id: u.id }));
        return [found, []];
      }

      if (sql.startsWith('INSERT INTO users (full_name, email, password_hash)')) {
        const [fullName, email, passwordHash] = params;
        if (users.some((u) => u.email === email)) {
          const err = new Error('Duplicate entry');
          err.code = 'ER_DUP_ENTRY';
          throw err;
        }
        const user = {
          id: nextId++,
          full_name: fullName,
          email,
          password_hash: passwordHash,
          created_at: new Date().toISOString()
        };
        users.push(user);
        return [{ insertId: user.id }, []];
      }

      if (sql.startsWith('SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ?')) {
        const [email] = params;
        const found = users.filter((u) => u.email === email);
        return [found, []];
      }

      throw new Error(`Unexpected SQL in mock pool: ${sql}`);
    }
  };
}

function request(baseUrl, method, path, { body, cookie } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const headers = {};

    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    if (cookie) {
      headers.Cookie = cookie;
    }

    const req = http.request(
      url,
      { method, headers },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          let json = null;
          try {
            json = raw ? JSON.parse(raw) : null;
          } catch (_err) {
            json = null;
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            text: raw,
            json
          });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

function extractSessionCookie(setCookieHeader) {
  if (!Array.isArray(setCookieHeader)) return '';
  const match = setCookieHeader.find((c) => c.startsWith('securegate.sid='));
  return match ? match.split(';')[0] : '';
}

test('SecureGate authentication flow, validation, protection, and logout', async (t) => {
  const mockPool = createMockPool();
  const app = createApp({
    dbPool: mockPool,
    sessionSecret: 'test-only-session-secret-with-sufficient-entropy-123456'
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  t.after(() => {
    server.close();
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  await t.test('rejects unauthenticated access to protected dashboard and /api/auth/me', async () => {
    const pageRes = await request(baseUrl, 'GET', '/dashboard');
    assert.equal(pageRes.status, 302);
    assert.equal(pageRes.headers.location, '/');
    assert.match(pageRes.headers['cache-control'], /no-store/);

    const htmlPageRes = await request(baseUrl, 'GET', '/dashboard.html');
    assert.equal(htmlPageRes.status, 302);
    assert.equal(htmlPageRes.headers.location, '/');

    const apiRes = await request(baseUrl, 'GET', '/api/auth/me');
    assert.equal(apiRes.status, 401);
    assert.equal(apiRes.json.success, false);
  });

  await t.test('validates registration fields and password policy on the server', async () => {
    const badRes = await request(baseUrl, 'POST', '/api/auth/register', {
      body: {
        fullName: 'A',
        email: 'not-an-email',
        password: 'weak',
        confirmPassword: 'different'
      }
    });

    assert.equal(badRes.status, 400);
    assert.equal(badRes.json.success, false);
    assert.ok(badRes.json.errors.fullName);
    assert.ok(badRes.json.errors.email);
    assert.ok(badRes.json.errors.password);
    assert.ok(badRes.json.errors.confirmPassword);
  });

  await t.test('registers user with bcrypt hash, uses parameterized SQL, and prevents duplicate email', async () => {
    const regRes = await request(baseUrl, 'POST', '/api/auth/register', {
      body: {
        fullName: 'Payal Sharma',
        email: 'Payal@Example.com',
        password: 'StrongPassword#2026',
        confirmPassword: 'StrongPassword#2026'
      }
    });

    assert.equal(regRes.status, 201);
    assert.equal(regRes.json.success, true);
    assert.equal(regRes.json.user.email, 'payal@example.com');
    assert.equal(regRes.json.user.password_hash, undefined);
    assert.equal(regRes.json.user.passwordHash, undefined);

    assert.equal(mockPool.users.length, 1);
    const saved = mockPool.users[0];
    assert.notEqual(saved.password_hash, 'StrongPassword#2026');
    assert.match(saved.password_hash, /^\$2[aby]\$/);

    // Verify parameterized queries used ? placeholders
    const insertQuery = mockPool.recordedQueries.find((q) => q.sql.startsWith('INSERT INTO users'));
    assert.ok(insertQuery);
    assert.ok(insertQuery.sql.includes('VALUES (?, ?, ?)'));

    // Duplicate registration check
    const dupRes = await request(baseUrl, 'POST', '/api/auth/register', {
      body: {
        fullName: 'Payal Sharma',
        email: 'payal@example.com',
        password: 'StrongPassword#2026',
        confirmPassword: 'StrongPassword#2026'
      }
    });

    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.json.success, false);
  });

  await t.test('returns generic 401 error for invalid credentials', async () => {
    const wrongPass = await request(baseUrl, 'POST', '/api/auth/login', {
      body: {
        email: 'payal@example.com',
        password: 'WrongPassword#123'
      }
    });

    assert.equal(wrongPass.status, 401);
    assert.equal(wrongPass.json.message, 'Invalid email or password.');

    const unknownEmail = await request(baseUrl, 'POST', '/api/auth/login', {
      body: {
        email: 'nobody@example.com',
        password: 'WrongPassword#123'
      }
    });

    assert.equal(unknownEmail.status, 401);
    assert.equal(unknownEmail.json.message, 'Invalid email or password.');
  });

  await t.test('logs in, sets HTTP-only cookie, grants dashboard access, and destroys session on logout', async () => {
    const loginRes = await request(baseUrl, 'POST', '/api/auth/login', {
      body: {
        email: 'payal@example.com',
        password: 'StrongPassword#2026'
      }
    });

    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.json.success, true);
    assert.equal(loginRes.json.redirectTo, '/dashboard');
    assert.equal(loginRes.json.user.password_hash, undefined);

    const setCookies = loginRes.headers['set-cookie'];
    assert.ok(Array.isArray(setCookies));
    const sidHeader = setCookies.find((c) => c.startsWith('securegate.sid='));
    assert.ok(sidHeader);
    assert.match(sidHeader, /HttpOnly/i);
    assert.match(sidHeader, /SameSite=Lax/i);

    const cookie = extractSessionCookie(setCookies);

    // Authenticated dashboard HTML access
    const dashRes = await request(baseUrl, 'GET', '/dashboard', { cookie });
    assert.equal(dashRes.status, 200);
    assert.match(dashRes.headers['cache-control'], /no-store/);
    assert.match(dashRes.text, /Welcome back/);

    // Authenticated /api/auth/me access
    const meRes = await request(baseUrl, 'GET', '/api/auth/me', { cookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.user.fullName, 'Payal Sharma');
    assert.equal(meRes.json.user.email, 'payal@example.com');
    assert.equal(meRes.json.user.password_hash, undefined);

    // Logout destroys session
    const logoutRes = await request(baseUrl, 'POST', '/api/auth/logout', { cookie });
    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.json.success, true);

    // Previous cookie no longer grants access
    const afterLogoutMe = await request(baseUrl, 'GET', '/api/auth/me', { cookie });
    assert.equal(afterLogoutMe.status, 401);

    const afterLogoutDash = await request(baseUrl, 'GET', '/dashboard', { cookie });
    assert.equal(afterLogoutDash.status, 302);
    assert.equal(afterLogoutDash.headers.location, '/');
  });
});
