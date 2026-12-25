/**
 * HTTPS Redirect Middleware
 * Enforces HTTPS in production environments
 * Redirects HTTP requests to HTTPS to prevent man-in-the-middle attacks
 */

export const httpsRedirect = (req, res, next) => {
  // Only enforce in production
  if (process.env.NODE_ENV === 'production') {
    // Check if the connection is secure
    // X-Forwarded-Proto header is set by reverse proxies (Render, Vercel, etc.)
    if (req.headers['x-forwarded-proto'] !== 'https') {
      // Redirect to HTTPS
      const redirectUrl = `https://${req.headers.host}${req.originalUrl}`;
      return res.redirect(301, redirectUrl);
    }
  }

  // Continue to next middleware/route
  next();
};
