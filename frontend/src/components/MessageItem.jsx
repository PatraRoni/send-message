// src/components/MessageItem.jsx
import { memo } from 'react';

const MessageItem = memo(({ message, isOwn, showSender, isGroup }) => {
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getSenderName = () => {
    if (typeof message.sender === 'object') {
      return message.sender.username;
    }
    return message.senderName || 'Unknown';
  };

  const getAvatarColor = (name) => {
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
      'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'
    ];
    const index = name?.charCodeAt(0) % colors.length || 0;
    return colors[index];
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3 group`}>
      {/* Avatar for others in group */}
      {!isOwn && isGroup && showSender && (
        <div className={`w-8 h-8 rounded-full flex-shrink-0 mr-2 flex items-center justify-center text-white text-sm font-medium ${getAvatarColor(getSenderName())}`}>
          {getSenderName()[0]?.toUpperCase()}
        </div>
      )}
      
      {/* Spacer for alignment when avatar hidden */}
      {!isOwn && isGroup && !showSender && (
        <div className="w-8 mr-2 flex-shrink-0" />
      )}

      <div className={`max-w-[70%] sm:max-w-[60%] lg:max-w-[50%]`}>
        {/* Sender name in group */}
        {!isOwn && isGroup && showSender && (
          <p className="text-xs text-gray-500 mb-1 ml-1">{getSenderName()}</p>
        )}
        
        <div
          className={`px-4 py-2.5 rounded-2xl shadow-sm ${
            isOwn
              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-md'
              : 'bg-white text-gray-800 rounded-bl-md border border-gray-100'
          }`}
        >
          <p className="break-words text-sm sm:text-base leading-relaxed">
            {message.content}
          </p>
          <p className={`text-xs mt-1.5 flex items-center gap-1 ${
            isOwn ? 'text-blue-100' : 'text-gray-400'
          }`}>
            {formatTime(message.createdAt || message.timestamp)}
            {isOwn && message.read && (
              <span className="ml-1">✓✓</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
});

MessageItem.displayName = 'MessageItem';

export default MessageItem;