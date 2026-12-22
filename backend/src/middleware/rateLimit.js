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
