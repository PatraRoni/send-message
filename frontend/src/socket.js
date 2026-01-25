// src/socket.js
import { io } from 'socket.io-client';

const SOCKET_URL = `http://${window.location.hostname}:5000`;

let socket = null;
let isConnecting = false;

export const connectSocket = () => {
  // Return existing connected socket
  if (socket?.connected) {
    console.log('🔌 Socket already connected:', socket.id);
    return socket;
  }

  // Prevent multiple connection attempts
  if (isConnecting) {
    console.log('🔌 Socket connection in progress...');
    return socket;
  }

  const token = localStorage.getItem('token');
  if (!token) {
    console.error('❌ No token found for socket connection');
    return null;
  }

  console.log('🔌 Creating new socket connection to:', SOCKET_URL);
  isConnecting = true;

  // Disconnect existing socket if any
  if (socket) {
    socket.disconnect();
  }

  socket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 10,
    timeout: 20000,
    forceNew: true
  });

  socket.on('connect', () => {
    console.log('✅ Socket connected:', socket.id);
    isConnecting = false;
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.id || user._id) {
      socket.emit('user_connected', { 
        userId: user.id || user._id
      });
      console.log('👤 Emitted user_connected:', user.id || user._id);
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('❌ Socket disconnected:', reason);
    isConnecting = false;
  });

  socket.on('connect_error', (error) => {
    console.error('❌ Socket connection error:', error.message);
    isConnecting = false;
  });

  socket.on('reconnect', (attemptNumber) => {
    console.log('🔄 Socket reconnected after', attemptNumber, 'attempts');
  });

  // Debug: Log all incoming events
  socket.onAny((event, ...args) => {
    console.log(`📥 Socket event received: ${event}`, args);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    console.log('👋 Disconnecting socket');
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    isConnecting = false;
  }
};

export const getSocket = () => socket;

// Wait for socket to be ready
export const waitForSocket = (timeout = 5000) => {
  return new Promise((resolve, reject) => {
    if (socket?.connected) {
      resolve(socket);
      return;
    }

    const startTime = Date.now();
    const checkInterval = setInterval(() => {
      if (socket?.connected) {
        clearInterval(checkInterval);
        resolve(socket);
      } else if (Date.now() - startTime > timeout) {
        clearInterval(checkInterval);
        reject(new Error('Socket connection timeout'));
      }
    }, 100);
  });
};