// An error the central error handler sends back to the client.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function stripHtml(value) {
  // PostgreSQL rejects null characters, so they are removed too.
  return value.replace(/<[^>]*>/g, '').replace(/[<>\0]/g, '').trim();
}

export function textField(value, label, maxLength) {
  if (typeof value !== 'string') throw httpError(400, `${label} is required`);
  const clean = stripHtml(value);
  if (!clean) throw httpError(400, `${label} is required`);
  if (clean.length > maxLength) {
    throw httpError(400, `${label} must be at most ${maxLength} characters`);
  }
  return clean;
}

export function emailField(value) {
  const email = textField(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Email is not valid');
  }
  return email;
}

// Passwords are never trimmed or stripped, only checked.
export function passwordField(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw httpError(400, 'Password must be at least 8 characters');
  }
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(value) > 72) {
    throw httpError(400, 'Password is too long');
  }
  return value;
}

export const TYPES = ['income', 'expense'];
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

export function oneOf(value, label, allowed) {
  if (!allowed.includes(value)) {
    throw httpError(400, `${label} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

// A positive whole number, given as a number or as text from the URL.
export function idField(value, label) {
  if (!/^[1-9]\d{0,8}$/.test(String(value))) {
    throw httpError(400, `${label} must be a positive whole number`);
  }
  return Number(value);
}

export function amountField(value) {
  if (typeof value !== 'number' || value <= 0 || !/^\d{1,10}(\.\d{1,2})?$/.test(String(value))) {
    throw httpError(400, 'Amount must be a number above 0 with at most 2 decimals');
  }
  return value;
}

export function dateField(value, label) {
  if (typeof value === 'string' && /^(19|20)\d{2}-\d{2}-\d{2}$/.test(value)) {
    // Rejects days that do not exist, such as 2026-02-30.
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)) return value;
  }
  throw httpError(400, `${label} must be a date like 2026-01-31`);
}
