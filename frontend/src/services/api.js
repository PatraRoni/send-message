// src/services/api.js
import axios from 'axios';

const API_URL = `http://${window.location.hostname}:5000/api`;

console.log('📡 API URL:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15000
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const register = async (username, email, password) => {
  const response = await api.post('/auth/register', { username, email, password });
  return response.data;
};

export const login = async (email, password) => {
  const response = await api.post('/auth/login', { email, password });
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// ==================== USERS ====================
export const getUsers = async () => {
  const response = await api.get('/users');
  return response.data;
};

export const searchUsers = async (query) => {
  const response = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
  return response.data;
};

export const getUserById = async (userId) => {
  const response = await api.get(`/users/${userId}`);
  return response.data;
};

// ==================== GROUPS ====================
export const getGroups = async () => {
  const response = await api.get('/groups');
  return response.data;
};

export const createGroup = async (data) => {
  const response = await api.post('/groups', data);
  return response.data;
};

export const getGroupById = async (groupId) => {
  const response = await api.get(`/groups/${groupId}`);
  return response.data;
};

export const updateGroup = async (groupId, data) => {
  const response = await api.put(`/groups/${groupId}`, data);
  return response.data;
};

export const deleteGroup = async (groupId) => {
  const response = await api.delete(`/groups/${groupId}`);
  return response.data;
};

export const addGroupMembers = async (groupId, userIds) => {
  const response = await api.post(`/groups/${groupId}/members`, { userIds });
  return response.data;
};

export const removeGroupMember = async (groupId, userId) => {
  const response = await api.delete(`/groups/${groupId}/members/${userId}`);
  return response.data;
};

export const leaveGroup = async (groupId) => {
  const response = await api.post(`/groups/${groupId}/leave`);
  return response.data;
};

export const makeAdmin = async (groupId, userId) => {
  const response = await api.post(`/groups/${groupId}/admins/${userId}`);
  return response.data;
};

export const removeAdmin = async (groupId, userId) => {
  const response = await api.delete(`/groups/${groupId}/admins/${userId}`);
  return response.data;
};

// ==================== MESSAGES ====================
export const getGroupMessages = async (groupId, page = 1, limit = 50) => {
  const response = await api.get(`/messages/group/${groupId}?page=${page}&limit=${limit}`);
  return response.data;
};

export const getDirectMessages = async (userId, page = 1, limit = 50) => {
  const response = await api.get(`/messages/dm/${userId}?page=${page}&limit=${limit}`);
  return response.data;
};

export const markAsRead = async (chatId, isGroup = false) => {
  const response = await api.put(`/messages/${chatId}/read?isGroup=${isGroup}`);
  return response.data;
};

export const getUnreadCounts = async () => {
  const response = await api.get('/messages/unread');
  return response.data;
};

export const deleteMessage = async (messageId) => {
  const response = await api.delete(`/messages/${messageId}`);
  return response.data;
};

// ==================== DIRECT CHATS ====================
export const getDirectChats = async () => {
  const response = await api.get('/chats/direct');
  return response.data;
};

export const createDirectChat = async (userId) => {
  const response = await api.post('/chats/direct', { userId });
  return response.data;
};

export default api;