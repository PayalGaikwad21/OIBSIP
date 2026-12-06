/**
 * Prevents browsers and intermediate proxies from caching sensitive
 * authentication or protected dashboard responses (protects against back-button viewing).
 */
function setNoCacheHeaders(req, res, next) {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, private',
    Pragma: 'no-cache',
    Expires: '0',
    'Surrogate-Control': 'no-store'
  });
  next();
}

/**
 * Protects API endpoints. Responds with 401 JSON if no valid session exists.
 */
function requireAuthApi(req, res, next) {
  setNoCacheHeaders(req, res, () => {
    if (!req.session || !req.session.user || !req.session.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }
    return next();
  });
}

/**
 * Protects HTML page routes (e.g. /dashboard). Redirects unauthenticated
 * requests to the login page.
 */
function requireAuthPage(req, res, next) {
  setNoCacheHeaders(req, res, () => {
    if (!req.session || !req.session.user || !req.session.user.id) {
      return res.redirect(302, '/');
    }
    return next();
  });
}

/**
 * Redirects already-authenticated users away from login/register pages
 * straight to the dashboard.
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) {
    return res.redirect(302, '/dashboard');
  }
  return next();
}

module.exports = {
  setNoCacheHeaders,
  requireAuthApi,
  requireAuthPage,
  redirectIfAuthenticated
};
