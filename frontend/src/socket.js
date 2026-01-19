import { io } from 'socket.io-client';

// Dynamic URL for network access
const SOCKET_URL = `http://${window.location.hostname}:5000`;

export let socket = null;

export const connectSocket = () => {
  if (socket && socket.connected) {
    return socket;
  }

  const token = localStorage.getItem('token');

  socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    auth: { token }, // Send token for authentication
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5
  });

  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket.id);
    
    // Auto-emit user_connected when socket connects
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && token) {
      socket.emit('user_connected', { 
        userId: user.id || user._id, 
        token 
      });
      console.log('👤 Emitted user_connected:', user.id || user._id);
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Socket connection error:', error.message);
  });

  socket.on('error', (error) => {
    console.error('❌ Socket error:', error);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('👋 Socket manually disconnected');
  }
};

export const getSocket = () => socket;