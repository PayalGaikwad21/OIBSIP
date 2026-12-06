const bcrypt = require('bcrypt');
const { pool: defaultPool } = require('../config/db');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_POLICY = {
  minLength: 8,
  maxLength: 72,
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /\d/,
  special: /[^A-Za-z0-9\s]/
};

// Precomputed valid bcrypt hash used to equalize timing when an email is not found.
const DUMMY_PASSWORD_HASH =
  '$2b$10$CwTycUXWue0Thq9StjUM0uJ8hX9iJ6/6K0z7x3E6k8Q5H9tG6yP0W';

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 255 && EMAIL_REGEX.test(email);
}

function validatePasswordPolicy(password) {
  const errors = [];
  if (typeof password !== 'string' || password.length < PASSWORD_POLICY.minLength) {
    errors.push(`Password must be at least ${PASSWORD_POLICY.minLength} characters long.`);
  }
  if (typeof password === 'string' && password.length > PASSWORD_POLICY.maxLength) {
    errors.push(`Password must not exceed ${PASSWORD_POLICY.maxLength} characters.`);
  }
  if (typeof password === 'string') {
    if (!PASSWORD_POLICY.uppercase.test(password)) {
      errors.push('Password must include at least one uppercase letter.');
    }
    if (!PASSWORD_POLICY.lowercase.test(password)) {
      errors.push('Password must include at least one lowercase letter.');
    }
    if (!PASSWORD_POLICY.number.test(password)) {
      errors.push('Password must include at least one number.');
    }
    if (!PASSWORD_POLICY.special.test(password)) {
      errors.push('Password must include at least one special character.');
    }
  }
  return errors;
}

function validateRegistrationInput(body) {
  const errors = {};
  const rawName = typeof body?.fullName === 'string' ? body.fullName.trim() : '';
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';
  const confirmPassword =
    typeof body?.confirmPassword === 'string' ? body.confirmPassword : '';

  if (!rawName) {
    errors.fullName = 'Full name is required.';
  } else if (rawName.length < 2 || rawName.length > 100) {
    errors.fullName = 'Full name must be between 2 and 100 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const passwordErrors = validatePasswordPolicy(password);
  if (!password) {
    errors.password = 'Password is required.';
  } else if (passwordErrors.length > 0) {
    errors.password = passwordErrors[0];
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      fullName: rawName,
      email,
      password
    }
  };
}

function getSaltRounds() {
  const parsed = Number(process.env.BCRYPT_SALT_ROUNDS);
  if (Number.isInteger(parsed) && parsed >= 10 && parsed <= 14) {
    return parsed;
  }
  return 10;
}

function createAuthController(dbPool = defaultPool) {
  async function register(req, res, next) {
    try {
      const { isValid, errors, sanitized } = validateRegistrationInput(req.body);
      if (!isValid) {
        const firstError = Object.values(errors)[0];
        return res.status(400).json({
          success: false,
          message: firstError,
          errors
        });
      }

      const [existingUsers] = await dbPool.execute(
        'SELECT id FROM users WHERE email = ? LIMIT 1',
        [sanitized.email]
      );

      if (existingUsers.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
          errors: { email: 'This email address is already registered.' }
        });
      }

      const passwordHash = await bcrypt.hash(sanitized.password, getSaltRounds());

      const [result] = await dbPool.execute(
        'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
        [sanitized.fullName, sanitized.email, passwordHash]
      );

      return res.status(201).json({
        success: true,
        message: 'Account created successfully! Redirecting to sign in...',
        user: {
          id: result.insertId,
          fullName: sanitized.fullName,
          email: sanitized.email
        }
      });
    } catch (error) {
      if (error && error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
          errors: { email: 'This email address is already registered.' }
        });
      }
      return next(error);
    }
  }

  async function login(req, res, next) {
    try {
      const email = normalizeEmail(req.body?.email);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      const errors = {};
      if (!email) {
        errors.email = 'Email address is required.';
      } else if (!isValidEmail(email)) {
        errors.email = 'Please enter a valid email address.';
      }

      if (!password) {
        errors.password = 'Password is required.';
      }

      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          success: false,
          message: Object.values(errors)[0],
          errors
        });
      }

      const [rows] = await dbPool.execute(
        'SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ? LIMIT 1',
        [email]
      );

      const user = rows[0];
      const hashToCheck = user ? user.password_hash : DUMMY_PASSWORD_HASH;
      const isMatch = await bcrypt.compare(password, hashToCheck);

      if (!user || !isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.'
        });
      }

      // Regenerate session ID upon authentication to prevent session fixation.
      return req.session.regenerate((regenErr) => {
        if (regenErr) {
          return next(regenErr);
        }

        const safeUser = {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          createdAt: user.created_at
        };

        req.session.user = safeUser;

        return req.session.save((saveErr) => {
          if (saveErr) {
            return next(saveErr);
          }

          return res.status(200).json({
            success: true,
            message: 'Sign in successful. Redirecting to your dashboard...',
            redirectTo: '/dashboard',
            user: safeUser
          });
        });
      });
    } catch (error) {
      return next(error);
    }
  }

  function getCurrentUser(req, res) {
    const user = req.session.user;
    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        createdAt: user.createdAt
      }
    });
  }

  function logout(req, res, next) {
    const cookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/'
    };

    if (!req.session) {
      res.clearCookie('securegate.sid', cookieOptions);
      return res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
      });
    }

    return req.session.destroy((err) => {
      if (err) {
        return next(err);
      }

      res.clearCookie('securegate.sid', cookieOptions);
      return res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
      });
    });
  }

  return {
    register,
    login,
    getCurrentUser,
    logout
  };
}

module.exports = {
  createAuthController,
  validateRegistrationInput,
  validatePasswordPolicy,
  isValidEmail,
  normalizeEmail
};
