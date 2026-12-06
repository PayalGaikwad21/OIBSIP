const express = require('express');
const { createAuthController } = require('../controllers/authController');
const {
  requireAuthApi,
  setNoCacheHeaders
} = require('../middleware/authMiddleware');

function createAuthRouter(dbPool) {
  const router = express.Router();
  const authController = createAuthController(dbPool);

  router.post('/register', setNoCacheHeaders, authController.register);
  router.post('/login', setNoCacheHeaders, authController.login);
  router.get('/me', requireAuthApi, authController.getCurrentUser);
  router.post('/logout', setNoCacheHeaders, authController.logout);

  return router;
}

module.exports = createAuthRouter;
