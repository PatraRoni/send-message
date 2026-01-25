// src/components/MessageBox.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import MessageItem from './MessageItem';
import TypingIndicator from './TypingIndicator';
import { useSocket } from '../hooks/useSocket';
import { useChat } from '../context/ChatContext';
import { PaperAirplaneIcon, FaceSmileIcon } from '@heroicons/react/24/solid';

const MessageBox = ({ currentUser, selectedChat, isGroup }) => {
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  
  const { state } = useChat();
  const { messages, typingUsers } = state;

  // Get the correct chat ID for messaging
  const getChatId = useCallback(() => {
    if (!selectedChat) return null;
    
    if (isGroup) {
      return selectedChat._id;
    } else {
      // For direct messages, get the other participant's ID
      const currentUserId = currentUser?.id || currentUser?._id;
      const otherUser = selectedChat.participants?.find(
        p => (p._id || p.id) !== currentUserId
      );
      return otherUser?._id || otherUser?.id || selectedChat._id;
    }
  }, [selectedChat, isGroup, currentUser]);

  const chatId = getChatId();
  
  // Pass selectedChat ID to useSocket for filtering
  const { sendMessage, sendTyping } = useSocket(currentUser, chatId);

  const typingList = typingUsers[selectedChat?._id] || [];

  // Debug messages
  useEffect(() => {
    console.log('📋 MessageBox - Messages count:', messages.length);
    if (messages.length > 0) {
      console.log('📋 Last message:', messages[messages.length - 1]);
    }
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [selectedChat]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleTyping = useCallback(() => {
    if (!chatId) return;

    sendTyping(chatId, true, isGroup);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(chatId, false, isGroup);
    }, 2000);
  }, [chatId, isGroup, sendTyping]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    const messageContent = newMessage.trim();
    
    if (!messageContent || isSending || !selectedChat) {
      console.log('⚠️ Cannot send:', { 
        hasContent: !!messageContent, 
        isSending, 
        hasSelectedChat: !!selectedChat 
      });
      return;
    }

    console.log('📤 Sending message:', { 
      content: messageContent, 
      chatId,
      isGroup 
    });

    setIsSending(true);
    
    const success = sendMessage(messageContent, isGroup, chatId);

    if (success) {
      console.log('✅ Message emit successful');
      setNewMessage('');
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      sendTyping(chatId, false, isGroup);
    } else {
      console.error('❌ Failed to send message');
    }
    
    setIsSending(false);
    inputRef.current?.focus();
  };

  const isOwnMessage = (message) => {
    const currentUserId = currentUser?.id || currentUser?._id;
    const senderId = typeof message.sender === 'object' 
      ? (message.sender._id || message.sender.id)
      : message.sender;
    return senderId === currentUserId;
  };

  const shouldShowSender = (index) => {
    if (!isGroup) return false;
    if (index === 0) return true;
    
    const currentMsg = messages[index];
    const prevMsg = messages[index - 1];
    
    const currentSenderId = typeof currentMsg.sender === 'object' 
      ? (currentMsg.sender._id || currentMsg.sender.id)
      : currentMsg.sender;
    const prevSenderId = typeof prevMsg.sender === 'object' 
      ? (prevMsg.sender._id || prevMsg.sender.id)
      : prevMsg.sender;
      
    return currentSenderId !== prevSenderId;
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50 min-h-0">
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-8">
              <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                <span className="text-4xl">💬</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No messages yet
              </h3>
              <p className="text-gray-500">
                {isGroup 
                  ? 'Be the first to send a message to the group!'
                  : 'Start the conversation by sending a message!'
                }
              </p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <MessageItem
                key={message._id || `msg-${index}`}
                message={message}
                isOwn={isOwnMessage(message)}
                showSender={shouldShowSender(index)}
                isGroup={isGroup}
              />
            ))}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicator */}
      {typingList.length > 0 && (
        <TypingIndicator users={typingList} />
      )}

      {/* Input Area */}
      <div className="p-3 sm:p-4 bg-white border-t border-gray-200">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2 sm:gap-3">
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                if (e.target.value.trim()) {
                  handleTyping();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type a message..."
              className="w-full px-4 py-2.5 sm:py-3 bg-gray-100 border-0 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm sm:text-base pr-12"
              disabled={isSending}
              autoComplete="off"
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
            >
              <FaceSmileIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>

          <button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            className="p-2.5 sm:p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full hover:from-blue-600 hover:to-blue-700 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed shadow-lg disabled:shadow-none flex-shrink-0"
          >
            {isSending ? (
              <div className="w-5 h-5 sm:w-6 sm:h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <PaperAirplaneIcon className="w-5 h-5 sm:w-6 sm:h-6" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MessageBox;