const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// The app registers these once, to show errors and to react to an expired session.
const listeners = { error: () => {}, expired: () => {} };

export function onApi(event, listener) {
  listeners[event] = listener;
}

function fail(status, message) {
  listeners.error(message);
  const err = new Error(message);
  err.status = status;
  return err;
}

// Calls the API, for example api('/auth/login', { method: 'POST', body: {...} }).
export async function api(path, { method = 'GET', body } = {}) {
  listeners.error('');
  const token = getToken();

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw fail(0, 'Cannot reach the server. Check that it is running.');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;

  // A 401 for a token we sent means the session is over. A reply to an old
  // token is ignored, so it cannot log out a newer session.
  if (res.status === 401 && token) {
    if (token === getToken()) listeners.expired();
    const err = new Error('Your session expired. Please log in again.');
    err.status = 401;
    throw err;
  }

  const fallback = res.status === 429
    ? 'Too many requests. Please try again later.'
    : 'Something went wrong';
  throw fail(res.status, data.error || fallback);
}
