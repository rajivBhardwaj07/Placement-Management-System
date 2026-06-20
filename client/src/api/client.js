// Central axios instance. Attaches JWT, normalizes errors, handles 401.
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

// Attach token from localStorage on every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap { success, data, message } and surface clean errors.
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status;
    const message =
      err.response?.data?.message || err.message || 'Something went wrong';
    // Auto-logout on auth failure (but not during the login attempt itself).
    if (status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('pms_token');
      localStorage.removeItem('pms_user');
      if (!location.pathname.startsWith('/login')) location.assign('/login');
    }
    return Promise.reject({ status, message, data: err.response?.data?.data });
  }
);

export default api;
