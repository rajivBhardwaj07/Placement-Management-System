// Auth state: current user + token, persisted to localStorage.
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('pms_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  // On mount, if we have a token, refresh the user profile.
  useEffect(() => {
    const token = localStorage.getItem('pms_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then((res) => persist(res.data.user, token))
      .catch(() => logout())
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function persist(u, token) {
    setUser(u);
    localStorage.setItem('pms_user', JSON.stringify(u));
    if (token) localStorage.setItem('pms_token', token);
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    persist(res.data.user, res.data.token);
    return res.data.user;
  }

  async function register(payload) {
    const res = await api.post('/auth/register', payload);
    persist(res.data.user, res.data.token);
    return res.data.user;
  }

  function logout() {
    setUser(null);
    localStorage.removeItem('pms_token');
    localStorage.removeItem('pms_user');
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
