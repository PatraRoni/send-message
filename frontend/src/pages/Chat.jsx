// src/pages/Chat.jsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChatProvider, useChat } from '../context/ChatContext';
import { useSocket } from '../hooks/useSocket';
import { connectSocket, disconnectSocket, getSocket } from '../socket';
import MessageBox from '../components/MessageBox';
import GroupList from '../components/GroupList';
import CreateGroupModal from '../components/CreateGroupModal';
import GroupInfo from '../components/GroupInfo';
import {
  getUsers,
  getGroups,
  getDirectChats,
  getGroupMessages,
  getDirectMessages,
  createGroup,
  createDirectChat,
  updateGroup,
  deleteGroup,
  addGroupMembers,
  removeGroupMember,
  leaveGroup,
  makeAdmin,
  removeAdmin,
  markAsRead
} from '../services/api';
import {
  Bars3Icon,
  XMarkIcon,
  InformationCircleIcon,
  ArrowLeftIcon,
  UserGroupIcon
} from '@heroicons/react/24/solid';

const ChatContent = ({ setIsAuth }) => {
  const navigate = useNavigate();
  const { 
    state, 
    setGroups, 
    setMessages, 
    setSelectedChat, 
    addGroup, 
    updateGroup: updateGroupState, 
    removeGroup,
    setOnlineUsers 
  } = useChat();
  
  const { selectedChat, messages, onlineUsers, unreadCounts } = state;

  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [groups, setGroupsLocal] = useState([]);
  const [directChats, setDirectChats] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Get chatId for useSocket
  const getSelectedChatId = useCallback(() => {
    if (!selectedChat || !currentUser) return null;
    
    if (selectedChat.type === 'group') {
      return selectedChat._id;
    } else {
      const currentUserId = currentUser.id || currentUser._id;
      const otherUser = selectedChat.participants?.find(
        p => (p._id || p.id) !== currentUserId
      );
      return otherUser?._id || otherUser?.id;
    }
  }, [selectedChat, currentUser]);

  const { joinChat, leaveChat } = useSocket(currentUser, getSelectedChatId());

  // Initialize user and socket
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');

    if (!token || !userStr) {
      navigate('/');
      return;
    }

    try {
      const user = JSON.parse(userStr);
      const normalizedUser = {
        ...user,
        id: user.id || user._id,
        _id: user._id || user.id
      };

      console.log('👤 Setting current user:', normalizedUser.username);
      setCurrentUser(normalizedUser);

      // Connect socket
      const socket = connectSocket();

      if (socket) {
        const handleConnect = () => {
          console.log('🔌 Socket connected in Chat component');
          setIsConnected(true);
        };

        const handleDisconnect = (reason) => {
          console.log('🔌 Socket disconnected:', reason);
          setIsConnected(false);
        };

        const handleUsersOnline = (userIds) => {
          console.log('👥 Online users updated:', userIds);
          setOnlineUsers(userIds);
        };

        socket.on('connect', handleConnect);
        socket.on('disconnect', handleDisconnect);
        socket.on('users_online', handleUsersOnline);

        // Check if already connected
        if (socket.connected) {
          setIsConnected(true);
        }

        return () => {
          socket.off('connect', handleConnect);
          socket.off('disconnect', handleDisconnect);
          socket.off('users_online', handleUsersOnline);
        };
      }
    } catch (error) {
      console.error('Error initializing:', error);
      navigate('/');
    }
  }, [navigate, setOnlineUsers]);

  // Load initial data
  useEffect(() => {
    if (!currentUser) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        console.log('📦 Loading initial data...');
        
        const [usersData, groupsData, directData] = await Promise.all([
          getUsers().catch(err => { console.error('Error loading users:', err); return []; }),
          getGroups().catch(err => { console.error('Error loading groups:', err); return []; }),
          getDirectChats().catch(err => { console.error('Error loading chats:', err); return []; })
        ]);

        console.log('📦 Data loaded:', {
          users: usersData.length,
          groups: groupsData.length,
          directChats: directData.length
        });

        setUsers(usersData);
        setGroupsLocal(groupsData);
        setGroups(groupsData);
        setDirectChats(directData);
      } catch (error) {
        console.error('Error loading data:', error);
        if (error.response?.status === 401) {
          handleLogout();
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [currentUser, setGroups]);

  const handleSelectChat = useCallback(async (chat) => {
    console.log('📌 Selecting chat:', chat.name || chat._id, 'Type:', chat.type);

    // Leave previous chat room
    if (selectedChat) {
      leaveChat(selectedChat._id);
    }

    // Clear messages first
    setMessages([]);

    // Handle new direct message
    if (chat.type === 'new-direct') {
      try {
        const newChat = await createDirectChat(chat.user._id || chat.user.id);
        setDirectChats(prev => {
          const exists = prev.some(c => c._id === newChat._id);
          if (exists) return prev;
          return [newChat, ...prev];
        });
        const chatWithType = { ...newChat, type: 'direct' };
        setSelectedChat(chatWithType);
        joinChat(newChat._id);
      } catch (error) {
        console.error('Error creating direct chat:', error);
      }
      setShowSidebar(false);
      return;
    }

    setSelectedChat(chat);
    setShowSidebar(false);
    setShowGroupInfo(false);

    // Join new chat room
    joinChat(chat._id);

    // Load messages
    try {
      let messagesData = [];
      
      if (chat.type === 'group') {
        console.log('📥 Loading group messages for:', chat._id);
        const response = await getGroupMessages(chat._id);
        messagesData = response.messages || response || [];
      } else {
        const currentUserId = currentUser.id || currentUser._id;
        const otherUser = chat.participants?.find(
          p => (p._id || p.id) !== currentUserId
        );
        const otherUserId = otherUser?._id || otherUser?.id;
        
        console.log('📥 Loading direct messages with:', otherUserId);
        const response = await getDirectMessages(otherUserId);
        messagesData = response.messages || response || [];
      }

      console.log('📨 Messages loaded:', messagesData.length);

      // Format messages
      const formattedMessages = messagesData.map(msg => ({
        _id: msg._id,
        sender: msg.sender,
        receiver: msg.receiver,
        group: msg.group,
        content: msg.content,
        createdAt: msg.createdAt || msg.timestamp,
        read: msg.read,
        readBy: msg.readBy,
        type: msg.type
      }));

      setMessages(formattedMessages);
      
      // Mark as read
      try {
        await markAsRead(chat._id, chat.type === 'group');
      } catch (err) {
        console.error('Error marking as read:', err);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      setMessages([]);
    }
  }, [selectedChat, currentUser, joinChat, leaveChat, setSelectedChat, setMessages]);

  const handleCreateGroup = async (groupData) => {
    try {
      const newGroup = await createGroup(groupData);
      setGroupsLocal(prev => [newGroup, ...prev]);
      addGroup(newGroup);
      setShowCreateModal(false);
      handleSelectChat({ ...newGroup, type: 'group' });
    } catch (error) {
      console.error('Error creating group:', error);
      throw error;
    }
  };

  const handleUpdateGroup = async (data) => {
    try {
      const updated = await updateGroup(selectedChat._id, data);
      setGroupsLocal(prev => prev.map(g => g._id === updated._id ? updated : g));
      updateGroupState(updated);
      setSelectedChat(prev => ({ ...prev, ...updated }));
    } catch (error) {
      console.error('Error updating group:', error);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm('Are you sure you want to delete this group?')) return;
    
    try {
      await deleteGroup(selectedChat._id);
      setGroupsLocal(prev => prev.filter(g => g._id !== selectedChat._id));
      removeGroup(selectedChat._id);
      setSelectedChat(null);
      setShowGroupInfo(false);
    } catch (error) {
      console.error('Error deleting group:', error);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    
    try {
      await leaveGroup(selectedChat._id);
      setGroupsLocal(prev => prev.filter(g => g._id !== selectedChat._id));
      removeGroup(selectedChat._id);
      setSelectedChat(null);
      setShowGroupInfo(false);
    } catch (error) {
      console.error('Error leaving group:', error);
    }
  };

  const handleAddMembers = async (userIds) => {
    try {
      const updated = await addGroupMembers(selectedChat._id, userIds);
      setGroupsLocal(prev => prev.map(g => g._id === updated._id ? updated : g));
      updateGroupState(updated);
      setSelectedChat(prev => ({ ...prev, ...updated }));
    } catch (error) {
      console.error('Error adding members:', error);
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      const updated = await removeGroupMember(selectedChat._id, userId);
      setGroupsLocal(prev => prev.map(g => g._id === updated._id ? updated : g));
      updateGroupState(updated);
      setSelectedChat(prev => ({ ...prev, ...updated }));
    } catch (error) {
      console.error('Error removing member:', error);
    }
  };

  const handleMakeAdmin = async (userId) => {
    try {
      const updated = await makeAdmin(selectedChat._id, userId);
      setGroupsLocal(prev => prev.map(g => g._id === updated._id ? updated : g));
      updateGroupState(updated);
      setSelectedChat(prev => ({ ...prev, ...updated }));
    } catch (error) {
      console.error('Error making admin:', error);
    }
  };

  const handleRemoveAdmin = async (userId) => {
    try {
      const updated = await removeAdmin(selectedChat._id, userId);
      setGroupsLocal(prev => prev.map(g => g._id === updated._id ? updated : g));
      updateGroupState(updated);
      setSelectedChat(prev => ({ ...prev, ...updated }));
    } catch (error) {
      console.error('Error removing admin:', error);
    }
  };

  const handleLogout = () => {
    console.log('👋 Logging out...');
    disconnectSocket();
    localStorage.clear();
    setIsAuth(false);
    navigate('/', { replace: true });
  };

  const getChatName = () => {
    if (!selectedChat) return '';
    if (selectedChat.type === 'group') return selectedChat.name;
    
    const currentUserId = currentUser?.id || currentUser?._id;
    const otherUser = selectedChat.participants?.find(
      p => (p._id || p.id) !== currentUserId
    );
    return otherUser?.username || 'Unknown';
  };

  const getChatStatus = () => {
    if (!selectedChat) return '';
    
    if (selectedChat.type === 'group') {
      const memberCount = selectedChat.members?.length || 0;
      return `${memberCount} member${memberCount !== 1 ? 's' : ''}`;
    }
    
    const currentUserId = currentUser?.id || currentUser?._id;
    const otherUser = selectedChat.participants?.find(
      p => (p._id || p.id) !== currentUserId
    );
    const otherId = otherUser?._id || otherUser?.id;
    const isOnline = onlineUsers.includes(otherId);
    return isOnline ? '🟢 Online' : '⚪ Offline';
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Loading your chats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex bg-gray-100 overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {showSidebar && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-80 lg:w-96 bg-white shadow-lg lg:shadow-none
        transform transition-transform duration-300 ease-in-out
        ${showSidebar ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold text-lg">
              {currentUser?.username?.[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold">{currentUser?.username}</h2>
              <p className="text-xs text-blue-100 flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                {isConnected ? 'Connected' : 'Disconnected'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 bg-white/20 rounded-lg text-sm hover:bg-white/30 transition-colors"
            >
              Logout
            </button>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-2 lg:hidden hover:bg-white/20 rounded-lg"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Group List */}
        <div className="h-[calc(100vh-64px)]">
          <GroupList
            groups={groups}
            directChats={directChats}
            users={users}
            selectedChat={selectedChat}
            onSelectChat={handleSelectChat}
            onlineUsers={onlineUsers}
            unreadCounts={unreadCounts}
            onCreateGroup={() => setShowCreateModal(true)}
            currentUser={currentUser}
          />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="h-16 px-4 flex items-center justify-between bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowSidebar(true)}
                  className="p-2 lg:hidden hover:bg-gray-100 rounded-lg"
                >
                  <ArrowLeftIcon className="w-5 h-5 text-gray-600" />
                </button>
                
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                  selectedChat.type === 'group' 
                    ? 'bg-gradient-to-br from-blue-400 to-blue-600' 
                    : 'bg-gradient-to-br from-purple-400 to-purple-600'
                }`}>
                  {selectedChat.type === 'group' ? (
                    <UserGroupIcon className="w-5 h-5" />
                  ) : (
                    getChatName()[0]?.toUpperCase()
                  )}
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-800">{getChatName()}</h3>
                  <p className="text-xs text-gray-500">{getChatStatus()}</p>
                </div>
              </div>

              {selectedChat.type === 'group' && (
                <button
                  onClick={() => setShowGroupInfo(true)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <InformationCircleIcon className="w-6 h-6 text-gray-500" />
                </button>
              )}
            </div>

            {/* Messages */}
            <MessageBox
              currentUser={currentUser}
              selectedChat={selectedChat}
              isGroup={selectedChat.type === 'group'}
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
            <div className="text-center p-8">
              <button
                onClick={() => setShowSidebar(true)}
                className="lg:hidden mb-6 px-6 py-3 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 transition-colors shadow-lg"
              >
                <Bars3Icon className="w-5 h-5 inline-block mr-2" />
                Open Chats
              </button>
              
              <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center shadow-inner">
                <span className="text-6xl">💬</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-700 mb-2">
                Welcome to Group Chat
              </h2>
              <p className="text-gray-500 max-w-sm mx-auto">
                Select a conversation or create a new group to start chatting.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Group Info Panel */}
      {showGroupInfo && selectedChat?.type === 'group' && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setShowGroupInfo(false)}
          />
          <div className="fixed lg:static right-0 top-0 bottom-0 w-80 z-50 lg:z-auto lg:border-l lg:border-gray-200 bg-white">
            <GroupInfo
              group={selectedChat}
              currentUser={currentUser}
              onClose={() => setShowGroupInfo(false)}
              onAddMembers={handleAddMembers}
              onRemoveMember={handleRemoveMember}
              onLeaveGroup={handleLeaveGroup}
              onDeleteGroup={handleDeleteGroup}
              onMakeAdmin={handleMakeAdmin}
              onRemoveAdmin={handleRemoveAdmin}
              onUpdateGroup={handleUpdateGroup}
              onlineUsers={onlineUsers}
              allUsers={users}
            />
          </div>
        </>
      )}

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateGroup={handleCreateGroup}
        users={users}
        currentUser={currentUser}
      />
    </div>
  );
};

const Chat = ({ setIsAuth }) => (
  <ChatProvider>
    <ChatContent setIsAuth={setIsAuth} />
  </ChatProvider>
);

export default Chat;