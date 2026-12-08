// Role-based access: authorize('agent') or authorize('agent', 'admin')
// Must run after authGuard, which sets req.user.
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: this action requires role ${roles.join(' or ')}`,
      });
    }
    next();
  };
}

module.exports = authorize;
