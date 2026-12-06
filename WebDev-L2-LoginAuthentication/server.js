const path = require('path');
const express = require('express');
const session = require('express-session');
require('dotenv').config();

const { pool, testDatabaseConnection } = require('./config/db');
const createAuthRouter = require('./routes/authRoutes');
const {
  setNoCacheHeaders,
  requireAuthPage,
  redirectIfAuthenticated
} = require('./middleware/authMiddleware');

function createApp(options = {}) {
  const dbPool = options.dbPool || pool;
  const sessionSecret = options.sessionSecret || process.env.SESSION_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!sessionSecret || sessionSecret === 'replace_with_a_strong_random_session_secret') {
    throw new Error(
      'SESSION_SECRET is missing or still set to the placeholder value. Set a strong SESSION_SECRET in your .env file.'
    );
  }

  const app = express();
  const publicDir = path.join(__dirname, 'public');

  if (isProduction) {
    app.set('trust proxy', 1);
  }

  // Baseline security headers
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    next();
  });

  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  const maxAgeMs = Number(process.env.SESSION_MAX_AGE_MS) || 1000 * 60 * 60 * 24;

  app.use(
    session({
      name: 'securegate.sid',
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: maxAgeMs
      }
    })
  );

  // Auth API routes
  app.use('/api/auth', createAuthRouter(dbPool));

  // Protected & Auth HTML page routes (must be registered BEFORE static middleware)
  app.get(['/', '/index.html'], setNoCacheHeaders, redirectIfAuthenticated, (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.get(
    ['/register', '/register.html'],
    setNoCacheHeaders,
    redirectIfAuthenticated,
    (req, res) => {
      res.sendFile(path.join(publicDir, 'register.html'));
    }
  );

  app.get(
    ['/dashboard', '/dashboard.html'],
    setNoCacheHeaders,
    requireAuthPage,
    (req, res) => {
      res.sendFile(path.join(publicDir, 'dashboard.html'));
    }
  );

  // Serve public CSS/JS assets (index disabled so '/' goes through route handler above)
  app.use(express.static(publicDir, { index: false }));

  // 404 handler
  app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({
        success: false,
        message: 'API endpoint not found.'
      });
    }
    return res.status(404).redirect('/');
  });

  // Centralized error handler (never leaks stack traces, SQL errors, or secrets)
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('[SecureGate Server Error]:', err.message || err);

    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON request payload.'
      });
    }

    if (req.path.startsWith('/api/')) {
      return res.status(500).json({
        success: false,
        message: 'An unexpected server error occurred. Please try again later.'
      });
    }

    return res.status(500).send('An unexpected server error occurred.');
  });

  return app;
}

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  let app;

  try {
    app = createApp();
  } catch (error) {
    console.error(`[Startup Error] ${error.message}`);
    process.exit(1);
  }

  try {
    await testDatabaseConnection(pool);
    console.log('MySQL database connection verified.');
  } catch (error) {
    console.error(
      `[Database Warning] Could not connect to MySQL on startup (${error.code || error.message}). Ensure MySQL is running and .env credentials are valid.`
    );
  }

  return app.listen(port, () => {
    console.log(`SecureGate server running at http://localhost:${port}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApp,
  startServer
};
