import { verifyToken } from '../utils/token.js';
import { httpError } from '../utils/validate.js';

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw httpError(401, 'Login required');

  try {
    const { id, role } = verifyToken(token);
    req.user = { id, role };
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }
  next();
}
