// Defense-in-depth only - your hosting platform/reverse proxy (Nginx, Render, Railway, etc.)
// should already terminate SSL and redirect HTTP -> HTTPS. This just refuses plain HTTP
// if it somehow reaches the app directly in production.
export const enforceHttps = (req, res, next) => {
  if (
    process.env.NODE_ENV === 'production' &&
    req.headers['x-forwarded-proto'] !== 'https'
  ) {
    return res.status(403).json({ error: 'HTTPS required' });
  }
  next();
};
