import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, onApi, setToken } from '../api.js';

const AuthContext = createContext(null);

// The API goes by the role inside the token, which only changes at login.
function tokenRole() {
  const payload = getToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload)).role;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    onApi('expired', () => {
      clearToken();
      setUser(null);
      setExpired(true);
    });

    // Restore the session after a page reload.
    if (!getToken()) return;
    api('/auth/me')
      .then((data) => setUser({ ...data.user, role: tokenRole() }))
      .catch(() => {}) // api() already reports the error
      .finally(() => setLoading(false));
  }, []);

  async function startSession(path, body) {
    setExpired(false);
    const data = await api(path, { method: 'POST', body });
    setToken(data.token);
    setUser(data.user);
  }

  const value = {
    user,
    loading,
    expired,
    login: (email, password) => startSession('/auth/login', { email, password }),
    register: (name, email, password) => startSession('/auth/register', { name, email, password }),
    logout: () => {
      clearToken();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
