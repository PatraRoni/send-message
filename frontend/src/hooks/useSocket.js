// src/hooks/useSocket.js
import { useEffect, useCallback, useRef } from 'react';
import { getSocket } from '../socket';
import { useChat } from '../context/ChatContext';

export const useSocket = (currentUser, selectedChatId) => {
  const { 
    addMessage, 
    setOnlineUsers, 
    setTyping, 
    addGroup, 
    updateGroup, 
    removeGroup,
    setUnread
  } = useChat();
  
  const typingTimeoutRef = useRef({});
  const currentUserRef = useRef(currentUser);
  const selectedChatIdRef = useRef(selectedChatId);

  // Keep refs updated
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    selectedChatIdRef.current = selectedChatId;
  }, [selectedChatId]);

  useEffect(() => {
    const socket = getSocket();
    
    if (!socket) {
      console.log('⚠️ useSocket: No socket available');
      return;
    }

    if (!currentUser) {
      console.log('⚠️ useSocket: No current user');
      return;
    }

    console.log('🔌 useSocket: Setting up event handlers for user:', currentUser.username);

    // Handler functions
    const handleUsersOnline = (userIds) => {
      console.log('👥 Users online:', userIds);
      setOnlineUsers(userIds);
    };

    const handleReceiveMessage = (message) => {
      console.log('📩 [receive_message] Received:', message);
      console.log('📩 Current selectedChatId:', selectedChatIdRef.current);
      
      // Check if this message is for the current conversation
      const messageForCurrentChat = checkMessageForCurrentChat(message, selectedChatIdRef.current, currentUserRef.current);
      
      if (messageForCurrentChat) {
        console.log('✅ Message is for current chat, adding to state');
        addMessage(formatMessage(message));
      } else {
        console.log('ℹ️ Message is for different chat, updating unread count');
        // Could update unread count here
      }
    };

    const handleMessageSent = (message) => {
      console.log('📤 [message_sent] Confirmation received:', message);
      console.log('📤 Current selectedChatId:', selectedChatIdRef.current);
      
      // Always add sent message to state (it's our own message)
      const messageForCurrentChat = checkMessageForCurrentChat(message, selectedChatIdRef.current, currentUserRef.current);
      
      if (messageForCurrentChat) {
        console.log('✅ Adding sent message to state');
        addMessage(formatMessage(message));
      }
    };

    const handleMessageError = (error) => {
      console.error('❌ Message error:', error);
      alert('Failed to send message: ' + (error.error || error.message || 'Unknown error'));
    };

    const handleUserTyping = ({ chatId, userId, username }) => {
      console.log('⌨️ User typing:', username, 'in', chatId);
      setTyping(chatId, [{ id: userId, username }]);

      const key = `${chatId}-${userId}`;
      if (typingTimeoutRef.current[key]) {
        clearTimeout(typingTimeoutRef.current[key]);
      }
      typingTimeoutRef.current[key] = setTimeout(() => {
        setTyping(chatId, []);
      }, 3000);
    };

    const handleUserStopTyping = ({ chatId, userId }) => {
      setTyping(chatId, []);
    };

    const handleGroupCreated = (group) => {
      console.log('🆕 Group created:', group);
      addGroup(group);
    };

    const handleGroupUpdated = (group) => {
      console.log('📝 Group updated:', group);
      updateGroup(group);
    };

    const handleGroupDeleted = (groupId) => {
      console.log('🗑️ Group deleted:', groupId);
      removeGroup(groupId);
    };

    const handleAddedToGroup = (group) => {
      console.log('➕ Added to group:', group);
      addGroup(group);
    };

    const handleRemovedFromGroup = (groupId) => {
      console.log('➖ Removed from group:', groupId);
      removeGroup(groupId);
    };

    // Register event handlers
    socket.off('users_online').on('users_online', handleUsersOnline);
    socket.off('receive_message').on('receive_message', handleReceiveMessage);
    socket.off('message_sent').on('message_sent', handleMessageSent);
    socket.off('message_error').on('message_error', handleMessageError);
    socket.off('user_typing').on('user_typing', handleUserTyping);
    socket.off('user_stop_typing').on('user_stop_typing', handleUserStopTyping);
    socket.off('group_created').on('group_created', handleGroupCreated);
    socket.off('group_updated').on('group_updated', handleGroupUpdated);
    socket.off('group_deleted').on('group_deleted', handleGroupDeleted);
    socket.off('added_to_group').on('added_to_group', handleAddedToGroup);
    socket.off('removed_from_group').on('removed_from_group', handleRemovedFromGroup);

    console.log('✅ Socket event handlers registered');

    // Cleanup
    return () => {
      console.log('🧹 Cleaning up socket event handlers');
      Object.values(typingTimeoutRef.current).forEach(clearTimeout);
      typingTimeoutRef.current = {};
    };
  }, [currentUser, addMessage, setOnlineUsers, setTyping, addGroup, updateGroup, removeGroup, setUnread]);

  // Helper: Format message for state
  const formatMessage = (message) => ({
    _id: message._id,
    sender: message.sender,
    receiver: message.receiver,
    group: message.group,
    content: message.content,
    createdAt: message.createdAt,
    read: message.read,
    readBy: message.readBy,
    type: message.type
  });

  // Helper: Check if message belongs to current chat
  const checkMessageForCurrentChat = (message, selectedChatId, currentUser) => {
    if (!selectedChatId || !currentUser) return false;
    
    const currentUserId = currentUser.id || currentUser._id;
    
    if (message.type === 'group') {
      return message.group === selectedChatId || message.group?._id === selectedChatId;
    } else {
      // Direct message
      const senderId = typeof message.sender === 'object' 
        ? (message.sender._id || message.sender.id) 
        : message.sender;
      const receiverId = typeof message.receiver === 'object'
        ? (message.receiver._id || message.receiver.id)
        : message.receiver;
      
      // Message is for current chat if:
      // - We sent it (sender is us, receiver is selectedChat)
      // - We received it (sender is selectedChat, receiver is us)
      return (senderId === currentUserId && receiverId === selectedChatId) ||
             (senderId === selectedChatId && receiverId === currentUserId);
    }
  };

  const sendMessage = useCallback((content, isGroup = false, chatId) => {
    const socket = getSocket();
    if (!socket?.connected) {
      console.error('❌ Socket not connected');
      alert('Not connected to server. Please refresh the page.');
      return false;
    }

    const currentUserId = currentUserRef.current?.id || currentUserRef.current?._id;
    
    if (!chatId) {
      console.error('❌ No chatId provided');
      return false;
    }

    const messageData = {
      chatId,
      content,
      isGroup,
      sender: currentUserId
    };

    console.log('📤 Emitting send_message:', messageData);
    socket.emit('send_message', messageData);

    return true;
  }, []);

  const joinChat = useCallback((chatId) => {
    const socket = getSocket();
    if (socket?.connected && chatId) {
      console.log('📥 Joining chat:', chatId);
      socket.emit('join_chat', { chatId });
    }
  }, []);

  const leaveChat = useCallback((chatId) => {
    const socket = getSocket();
    if (socket?.connected && chatId) {
      console.log('📤 Leaving chat:', chatId);
      socket.emit('leave_chat', { chatId });
    }
  }, []);

  const sendTyping = useCallback((chatId, isTyping, isGroup = false) => {
    const socket = getSocket();
    if (!socket?.connected || !chatId) return;

    socket.emit(isTyping ? 'typing' : 'stop_typing', { 
      chatId, 
      isGroup 
    });
  }, []);

  return {
    sendMessage,
    joinChat,
    leaveChat,
    sendTyping,
    isConnected: getSocket()?.connected || false
  };
};