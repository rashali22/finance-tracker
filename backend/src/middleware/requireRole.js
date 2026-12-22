import { httpError } from '../utils/validate.js';

// Use after requireAuth. The role comes from the token, not the database.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw httpError(403, 'You do not have access to this');
    }
    next();
  };
}
