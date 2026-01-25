// src/components/GroupList.jsx
import { useState, useMemo } from 'react';
import { 
  MagnifyingGlassIcon, 
  PlusIcon,
  UserGroupIcon,
  UserIcon,
  ChevronDownIcon
} from '@heroicons/react/24/solid';

const GroupList = ({ 
  groups, 
  directChats, 
  users,
  selectedChat, 
  onSelectChat, 
  onlineUsers,
  unreadCounts,
  onCreateGroup,
  currentUser
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'groups', 'direct'
  const [isExpanded, setIsExpanded] = useState({ groups: true, direct: true });

  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase();
    
    const filteredGroups = groups.filter(g => 
      g.name?.toLowerCase().includes(query)
    );
    
    const filteredDirect = directChats.filter(chat => {
      const otherUser = chat.participants?.find(
        p => (p._id || p.id) !== (currentUser?.id || currentUser?._id)
      );
      return otherUser?.username?.toLowerCase().includes(query);
    });

    // Also filter users who don't have existing chats
    const existingChatUserIds = directChats.map(chat => {
      const otherUser = chat.participants?.find(
        p => (p._id || p.id) !== (currentUser?.id || currentUser?._id)
      );
      return otherUser?._id || otherUser?.id;
    });

    const availableUsers = users.filter(u => 
      (u._id || u.id) !== (currentUser?.id || currentUser?._id) &&
      !existingChatUserIds.includes(u._id || u.id) &&
      u.username?.toLowerCase().includes(query)
    );

    return { filteredGroups, filteredDirect, availableUsers };
  }, [groups, directChats, users, searchQuery, currentUser]);

  const isSelected = (chat, type) => {
    if (!selectedChat) return false;
    return selectedChat._id === chat._id && selectedChat.type === type;
  };

  const getOnlineStatus = (userId) => onlineUsers.includes(userId);

  const getAvatarColor = (name) => {
    const colors = [
      'from-red-400 to-red-600',
      'from-blue-400 to-blue-600',
      'from-green-400 to-green-600',
      'from-yellow-400 to-yellow-600',
      'from-purple-400 to-purple-600',
      'from-pink-400 to-pink-600',
      'from-indigo-400 to-indigo-600',
      'from-teal-400 to-teal-600'
    ];
    const index = name?.charCodeAt(0) % colors.length || 0;
    return colors[index];
  };

  const renderChatItem = (item, type) => {
    const isGroup = type === 'group';
    let name, avatarLetter, isOnline = false;

    if (isGroup) {
      name = item.name;
      avatarLetter = item.name?.[0]?.toUpperCase() || 'G';
    } else {
      const otherUser = item.participants?.find(
        p => (p._id || p.id) !== (currentUser?.id || currentUser?._id)
      );
      name = otherUser?.username || 'Unknown';
      avatarLetter = name[0]?.toUpperCase() || 'U';
      isOnline = getOnlineStatus(otherUser?._id || otherUser?.id);
    }

    const unread = unreadCounts[item._id] || 0;
    const selected = isSelected(item, type);

    return (
      <div
        key={item._id}
        onClick={() => onSelectChat({ ...item, type })}
        className={`flex items-center gap-3 p-3 mx-2 rounded-xl cursor-pointer transition-all duration-200 ${
          selected
            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
            : 'hover:bg-gray-100'
        }`}
      >
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold bg-gradient-to-br ${getAvatarColor(name)}`}>
            {isGroup ? (
              <UserGroupIcon className="w-6 h-6" />
            ) : (
              avatarLetter
            )}
          </div>
          {!isGroup && isOnline && (
            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white"></div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className={`font-semibold truncate ${selected ? 'text-white' : 'text-gray-800'}`}>
              {name}
            </p>
            {item.lastMessage && (
              <span className={`text-xs ${selected ? 'text-blue-100' : 'text-gray-400'}`}>
                {new Date(item.lastMessage.createdAt).toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <p className={`text-sm truncate ${
              selected ? 'text-blue-100' : 'text-gray-500'
            }`}>
              {item.lastMessage?.content || (isGroup ? `${item.members?.length || 0} members` : 'Start a conversation')}
            </p>
            {unread > 0 && !selected && (
              <span className="ml-2 px-2 py-0.5 bg-blue-500 text-white text-xs font-medium rounded-full">
                {unread > 99 ? '99+' : unread}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Search */}
      <div className="p-4">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex px-4 gap-2 mb-2">
        {['all', 'groups', 'direct'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 text-sm font-medium rounded-full transition-all ${
              activeTab === tab
                ? 'bg-blue-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {/* Groups Section */}
        {(activeTab === 'all' || activeTab === 'groups') && (
          <div className="mb-4">
            <button
              onClick={() => setIsExpanded(p => ({ ...p, groups: !p.groups }))}
              className="flex items-center justify-between w-full px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-50"
            >
              <span className="flex items-center gap-2">
                <UserGroupIcon className="w-4 h-4" />
                Groups ({filteredItems.filteredGroups.length})
              </span>
              <ChevronDownIcon className={`w-4 h-4 transition-transform ${isExpanded.groups ? 'rotate-180' : ''}`} />
            </button>
            
            {isExpanded.groups && (
              <div className="space-y-1">
                {/* Create Group Button */}
                <button
                  onClick={onCreateGroup}
                  className="flex items-center gap-3 p-3 mx-2 rounded-xl text-blue-500 hover:bg-blue-50 w-[calc(100%-16px)] transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                    <PlusIcon className="w-6 h-6" />
                  </div>
                  <span className="font-medium">Create New Group</span>
                </button>

                {filteredItems.filteredGroups.map(group => 
                  renderChatItem(group, 'group')
                )}
              </div>
            )}
          </div>
        )}

        {/* Direct Messages Section */}
        {(activeTab === 'all' || activeTab === 'direct') && (
          <div>
            <button
              onClick={() => setIsExpanded(p => ({ ...p, direct: !p.direct }))}
              className="flex items-center justify-between w-full px-4 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-50"
            >
              <span className="flex items-center gap-2">
                <UserIcon className="w-4 h-4" />
                Direct Messages ({filteredItems.filteredDirect.length})
              </span>
              <ChevronDownIcon className={`w-4 h-4 transition-transform ${isExpanded.direct ? 'rotate-180' : ''}`} />
            </button>

            {isExpanded.direct && (
              <div className="space-y-1">
                {filteredItems.filteredDirect.map(chat => 
                  renderChatItem(chat, 'direct')
                )}

                {/* Available users to start chat */}
                {filteredItems.availableUsers.length > 0 && (
                  <>
                    <div className="px-4 py-2 text-xs text-gray-400 font-medium">
                      Start a new conversation
                    </div>
                    {filteredItems.availableUsers.map(user => (
                      <div
                        key={user._id || user.id}
                        onClick={() => onSelectChat({ 
                          _id: user._id || user.id,
                          type: 'new-direct',
                          user 
                        })}
                        className="flex items-center gap-3 p-3 mx-2 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
                      >
                        <div className="relative">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold bg-gradient-to-br ${getAvatarColor(user.username)}`}>
                            {user.username[0].toUpperCase()}
                          </div>
                          {getOnlineStatus(user._id || user.id) && (
                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white"></div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800">{user.username}</p>
                          <p className="text-sm text-gray-500">
                            {getOnlineStatus(user._id || user.id) ? '🟢 Online' : '⚪ Offline'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GroupList;