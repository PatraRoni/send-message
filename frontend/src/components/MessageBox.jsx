import { useState, useEffect, useRef } from 'react';
import { getSocket } from '../socket';

const MessageBox = ({ messages, currentUser, selectedUser }) => {
  const [newMessage, setNewMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || isSending) return;

    const socket = getSocket();
    if (!socket || !socket.connected) {
      alert('Not connected to server. Please refresh the page.');
      return;
    }

    const currentUserId = currentUser.id || currentUser._id;
    const receiverId = selectedUser._id || selectedUser.id;

    console.log('📤 Sending message:', {
      sender: currentUserId,
      receiver: receiverId,
      content: newMessage
    });

    setIsSending(true);

    socket.emit('send_message', {
      sender: currentUserId,
      receiver: receiverId,
      content: newMessage.trim()
    });

    setNewMessage('');
    setIsSending(false);
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isOwnMessage = (message) => {
    const currentUserId = currentUser.id || currentUser._id;
    const senderId = typeof message.sender === 'object' 
      ? message.sender._id 
      : message.sender;
    return senderId === currentUserId;
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            <div className="text-center">
              <div className="text-4xl mb-2">👋</div>
              <p>No messages yet. Say hello!</p>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = isOwnMessage(message);
            
            return (
              <div
                key={message._id}
                className={`mb-4 flex ${isOwn ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    isOwn
                      ? 'bg-blue-500 text-white rounded-br-none'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                  }`}
                >
                  <p className="break-words">{message.content}</p>
                  <p className={`text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
                    {formatTime(message.createdAt || message.timestamp)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-gray-300">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            className="bg-blue-500 text-white px-6 py-2 rounded-full hover:bg-blue-600 transition duration-200 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isSending ? '...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default MessageBox;