import { rateLimit } from 'express-rate-limit';

// Each call makes a separate counter: 5 requests per 15 minutes per IP.
export function authLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' },
  });
}

// Admin routes: 100 requests per hour per IP.
export const adminLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Try again later.' },
});

// Per logged in user, per hour. Use after requireAuth.
export function userLimiter(limit = 100) {
  return rateLimit({
    windowMs: 60 * 60 * 1000,
    limit,
    keyGenerator: (req) => String(req.user.id),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many requests. Try again later.' },
  });
}
