import axios from 'axios';

// Locally, VITE_API_URL is unset, so this resolves to the relative path
// '/api' — which Vite's dev-server proxy forwards to localhost:5000 (see
// vite.config.js). In production, the frontend (Vercel) and backend
// (Render/Railway/etc.) live on different domains, so there's no proxy —
// VITE_API_URL must be set to the backend's full public URL at build time.
const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

