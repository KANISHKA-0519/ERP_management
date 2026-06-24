/**
 * Role-based authorization. Use after `auth` middleware.
 * @param {...string} roles - allowed roles (e.g. 'admin', 'staff')
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authenticated' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: insufficient role' });
  }
  next();
};

module.exports = { requireRole };
