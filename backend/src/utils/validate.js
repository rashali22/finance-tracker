// An error the central error handler sends back to the client.
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function stripHtml(value) {
  return value.replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim();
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
