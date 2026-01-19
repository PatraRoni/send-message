import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUsers, getMessages } from '../services/api';
import { connectSocket, disconnectSocket, getSocket } from '../socket';
import MessageBox from '../components/MessageBox';

const Chat = ({ setIsAuth }) => {  // ✅ Receive setIsAuth prop
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      navigate('/');
      return;
    }

    const user = JSON.parse(userStr);
    const normalizedUser = {
      ...user,
      id: user.id || user._id,
      _id: user._id || user.id
    };
    
    setCurrentUser(normalizedUser);
    
    const socket = connectSocket();

    const handleConnect = () => {
      console.log('🔌 Socket connected in Chat');
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      console.log('🔌 Socket disconnected in Chat');
      setIsConnected(false);
    };

    const handleUsersOnline = (userIds) => {
      console.log('👥 Users online:', userIds);
      setOnlineUsers(userIds);
    };

    const handleReceiveMessage = (message) => {
      console.log('📩 Received message:', message);
      setMessages(prev => {
        const exists = prev.some(msg => msg._id === message._id);
        if (exists) return prev;
        return [...prev, {
          _id: message._id,
          sender: message.sender,
          receiver: message.receiver,
          content: message.content,
          createdAt: message.createdAt
        }];
      });
    };

    const handleMessageSent = (message) => {
      console.log('✅ Message sent confirmation:', message);
      setMessages(prev => {
        const exists = prev.some(msg => msg._id === message._id);
        if (exists) return prev;
        return [...prev, {
          _id: message._id,
          sender: message.sender,
          receiver: message.receiver,
          content: message.content,
          createdAt: message.createdAt
        }];
      });
    };

    const handleMessageError = (error) => {
      console.error('❌ Message error:', error);
      alert('Failed to send message: ' + (error.error || 'Unknown error'));
    };

    if (socket) {
      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);
      socket.on('users_online', handleUsersOnline);
      socket.on('receive_message', handleReceiveMessage);
      socket.on('message_sent', handleMessageSent);
      socket.on('message_error', handleMessageError);

      if (socket.connected) {
        setIsConnected(true);
      }
    }

    loadUsers();

    return () => {
      const s = getSocket();
      if (s) {
        s.off('connect', handleConnect);
        s.off('disconnect', handleDisconnect);
        s.off('users_online', handleUsersOnline);
        s.off('receive_message', handleReceiveMessage);
        s.off('message_sent', handleMessageSent);
        s.off('message_error', handleMessageError);
      }
    };
  }, [navigate]);

  const loadUsers = async () => {
    try {
      const data = await getUsers();
      console.log('👥 Loaded users:', data);
      setUsers(data);
    } catch (error) {
      console.error('❌ Error loading users:', error);
      if (error.response?.status === 401) {
        handleLogout();
      }
    }
  };

  const handleUserSelect = async (user) => {
    setSelectedUser(user);
    setMessages([]);
    
    try {
      const data = await getMessages(user._id);
      console.log('💬 Loaded messages:', data);
      
      const formattedMessages = data.map(msg => ({
        _id: msg._id,
        sender: typeof msg.sender === 'object' ? msg.sender._id : msg.sender,
        receiver: typeof msg.receiver === 'object' ? msg.receiver._id : msg.receiver,
        content: msg.content,
        createdAt: msg.createdAt || msg.timestamp
      }));
      
      setMessages(formattedMessages);
    } catch (error) {
      console.error('❌ Error loading messages:', error);
    }
  };

  // ✅ Fixed logout handler
  const handleLogout = () => {
    console.log('👋 Logging out...');
    
    // Disconnect socket first
    disconnectSocket();
    
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Update auth state - this triggers re-render in App
    setIsAuth(false);
    
    // Navigate to login
    navigate('/', { replace: true });
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Users Sidebar */}
      <div className="w-1/4 bg-white border-r border-gray-300">
        <div className="p-4 bg-blue-600 text-white">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold">Chats</h2>
              <p className="text-xs text-blue-200">
                {isConnected ? '🟢 Connected' : '🔴 Disconnected'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-500 px-3 py-1 rounded hover:bg-red-600 text-sm"
            >
              Logout
            </button>
          </div>
          {currentUser && (
            <p className="text-sm mt-2 text-blue-200">
              Logged in as: {currentUser.username}
            </p>
          )}
        </div>

        <div className="overflow-y-auto h-[calc(100vh-100px)]">
          {users.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              No users available
            </div>
          ) : (
            users.map((user) => (
              <div
                key={user._id}
                onClick={() => handleUserSelect(user)}
                className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-100 ${
                  selectedUser?._id === user._id ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-center">
                  <div className="relative">
                    <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                      {user.username[0].toUpperCase()}
                    </div>
                    {onlineUsers.includes(user._id) && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <div className="ml-3">
                    <p className="font-semibold">{user.username}</p>
                    <p className="text-sm text-gray-500">
                      {onlineUsers.includes(user._id) ? '🟢 Online' : '⚪ Offline'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedUser ? (
          <>
            <div className="p-4 bg-white border-b border-gray-300 flex items-center">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                {selectedUser.username[0].toUpperCase()}
              </div>
              <div className="ml-3">
                <h3 className="font-semibold">{selectedUser.username}</h3>
                <p className="text-sm text-gray-500">
                  {onlineUsers.includes(selectedUser._id) ? '🟢 Online' : '⚪ Offline'}
                </p>
              </div>
            </div>
            <MessageBox
              messages={messages}
              currentUser={currentUser}
              selectedUser={selectedUser}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="text-6xl mb-4">💬</div>
              <p className="text-2xl text-gray-400">Select a user to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;