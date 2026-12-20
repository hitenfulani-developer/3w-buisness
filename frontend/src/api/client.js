import axios from 'axios';

/** Base URL of the backend. Set VITE_API_URL in production (e.g. on Vercel). */
export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export const TOKEN_KEY = 'social_token';

const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 30000 });

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Broadcast auth failures so AuthContext can log the user out.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(err);
  }
);

/** Turn any axios error into a readable message. */
export const errorMessage = (err) => {
  if (axios.isCancel(err)) return null;
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (!err.response) return 'Cannot reach the server. It may be waking up — try again in a moment.';
  return 'Something went wrong';
};

export default api;
