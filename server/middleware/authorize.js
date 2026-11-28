/**
 * @module AuthorizeMiddleware
 * @author Developer 3 (AI, Security & DevOps Engineer)
 * @description Role-based access control middleware enforcing operator, buyer, and technician permissions.
 */

export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}. Your role: ${req.user.role}.`,
      });
    }

    return next();
  };
}
