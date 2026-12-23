import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle different error statuses
    if (error.response?.status === 401) {
      // Clear auth on unauthorized
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // For HTTP 429, include retry-after header info
    if (error.response?.status === 429) {
      const retryAfter = error.response?.headers?.['retry-after'];
      console.warn(`Rate limited (429). Retry-After: ${retryAfter}s`);
    }
    
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  signup: (email, password, name) =>
    api.post('/auth/signup', { email, password, name }),
  login: (email, password) =>
    api.post('/auth/login', { email, password }),
  getMe: () => api.get('/auth/me'),
  checkAdmin: () => api.get('/auth/admin/check'),
};

// Health check
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
