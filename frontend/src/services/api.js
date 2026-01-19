import axios from 'axios';

// Dynamic API URL for network access
const API_URL = `http://${window.location.hostname}:5000/api`;

console.log('📡 API URL:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('🔄 API Request:', config.method.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error('❌ Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log('✅ API Response:', response.config.url, response.status);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', error.response?.status, error.response?.data);
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export const register = async (username, email, password) => {
  const response = await api.post('/auth/register', { username, email, password });
  return response.data;
};

export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const getUsers = async () => {
  const response = await api.get('/chat/users');
  return response.data;
};

export const getMessages = async (userId) => {
  const response = await api.get(`/chat/messages/${userId}`);
  return response.data;
};

export const markMessagesAsRead = async (userId) => {
  const response = await api.put(`/chat/messages/read/${userId}`);
  return response.data;
};

export default api;