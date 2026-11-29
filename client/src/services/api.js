import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medicare_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for auth token expiration or deactivated/deleted account
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const code = error.response?.data?.code;
    if (
      error.response &&
      (error.response.status === 401 ||
        code === 'ACCOUNT_DEACTIVATED' ||
        code === 'ACCOUNT_DELETED')
    ) {
      // Clear invalid credentials if expired or account blocked
      if (localStorage.getItem('medicare_token')) {
        localStorage.removeItem('medicare_token');
        localStorage.removeItem('medicare_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
