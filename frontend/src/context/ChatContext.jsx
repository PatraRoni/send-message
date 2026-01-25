// src/context/ChatContext.jsx
import { createContext, useContext, useReducer, useCallback } from 'react';

const ChatContext = createContext(null);

const initialState = {
  groups: [],
  directMessages: [],
  selectedChat: null,
  messages: [],
  onlineUsers: [],
  typingUsers: {},
  unreadCounts: {},
  isLoading: false,
  error: null,
};

function chatReducer(state, action) {
  switch (action.type) {
    case 'SET_GROUPS':
      return { ...state, groups: action.payload };
    
    case 'ADD_GROUP':
      return { ...state, groups: [action.payload, ...state.groups] };
    
    case 'UPDATE_GROUP':
      return {
        ...state,
        groups: state.groups.map(g => 
          g._id === action.payload._id ? action.payload : g
        ),
        selectedChat: state.selectedChat?._id === action.payload._id 
          ? { ...state.selectedChat, ...action.payload }
          : state.selectedChat
      };
    
    case 'REMOVE_GROUP':
      return {
        ...state,
        groups: state.groups.filter(g => g._id !== action.payload),
        selectedChat: state.selectedChat?._id === action.payload 
          ? null 
          : state.selectedChat
      };
    
    case 'SET_DIRECT_MESSAGES':
      return { ...state, directMessages: action.payload };
    
    case 'SET_SELECTED_CHAT':
      return { ...state, selectedChat: action.payload };
    
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    
    case 'ADD_MESSAGE': {
      // Check if message already exists
      const messageId = action.payload._id || action.payload.id;
      const exists = state.messages.some(m => (m._id || m.id) === messageId);
      if (exists) {
        console.log('⚠️ Message already exists, skipping:', messageId);
        return state;
      }
      console.log('✅ Adding message to state:', action.payload.content);
      return { 
        ...state, 
        messages: [...state.messages, action.payload] 
      };
    }
    
    case 'SET_ONLINE_USERS':
      return { ...state, onlineUsers: action.payload };
    
    case 'SET_TYPING':
      return {
        ...state,
        typingUsers: {
          ...state.typingUsers,
          [action.payload.chatId]: action.payload.users
        }
      };
    
    case 'SET_UNREAD':
      return {
        ...state,
        unreadCounts: {
          ...state.unreadCounts,
          [action.payload.chatId]: action.payload.count
        }
      };
    
    case 'CLEAR_UNREAD':
      return {
        ...state,
        unreadCounts: {
          ...state.unreadCounts,
          [action.payload]: 0
        }
      };
    
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    case 'RESET':
      return initialState;
    
    default:
      return state;
  }
}

export function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  const setGroups = useCallback((groups) => {
    dispatch({ type: 'SET_GROUPS', payload: groups });
  }, []);

  const addGroup = useCallback((group) => {
    dispatch({ type: 'ADD_GROUP', payload: group });
  }, []);

  const updateGroup = useCallback((group) => {
    dispatch({ type: 'UPDATE_GROUP', payload: group });
  }, []);

  const removeGroup = useCallback((groupId) => {
    dispatch({ type: 'REMOVE_GROUP', payload: groupId });
  }, []);

  const setDirectMessages = useCallback((dms) => {
    dispatch({ type: 'SET_DIRECT_MESSAGES', payload: dms });
  }, []);

  const setSelectedChat = useCallback((chat) => {
    dispatch({ type: 'SET_SELECTED_CHAT', payload: chat });
  }, []);

  const setMessages = useCallback((messages) => {
    console.log('📝 Setting messages:', messages.length);
    dispatch({ type: 'SET_MESSAGES', payload: messages });
  }, []);

  const addMessage = useCallback((message) => {
    console.log('📨 addMessage called:', message);
    dispatch({ type: 'ADD_MESSAGE', payload: message });
  }, []);

  const setOnlineUsers = useCallback((users) => {
    dispatch({ type: 'SET_ONLINE_USERS', payload: users });
  }, []);

  const setTyping = useCallback((chatId, users) => {
    dispatch({ type: 'SET_TYPING', payload: { chatId, users } });
  }, []);

  const setUnread = useCallback((chatId, count) => {
    dispatch({ type: 'SET_UNREAD', payload: { chatId, count } });
  }, []);

  const clearUnread = useCallback((chatId) => {
    dispatch({ type: 'CLEAR_UNREAD', payload: chatId });
  }, []);

  const setLoading = useCallback((loading) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  }, []);

  const setError = useCallback((error) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  }, []);

  const reset = useCallback(() => {
    dispatch({ type: 'RESET' });
  }, []);

  const value = {
    state,
    setGroups,
    addGroup,
    updateGroup,
    removeGroup,
    setDirectMessages,
    setSelectedChat,
    setMessages,
    addMessage,
    setOnlineUsers,
    setTyping,
    setUnread,
    clearUnread,
    setLoading,
    setError,
    reset,
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
}

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
};