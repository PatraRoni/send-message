// src/components/MemberList.jsx
import { useState, useMemo } from 'react';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  UserPlusIcon,
  ShieldCheckIcon,
  EllipsisVerticalIcon,
  CheckIcon,
  CrownIcon
} from '@heroicons/react/24/solid';

const MemberList = ({
  members = [],
  admins = [],
  creator,
  currentUser,
  onlineUsers = [],
  allUsers = [],
  isAdmin = false,
  isCreator = false,
  onAddMembers,
  onRemoveMember,
  onMakeAdmin,
  onRemoveAdmin,
  onClose,
  showAddMembers = false,
  compact = false
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);
  const [isAddingMembers, setIsAddingMembers] = useState(showAddMembers);
  const [isLoading, setIsLoading] = useState(false);

  const currentUserId = currentUser?.id || currentUser?._id;
  const creatorId = typeof creator === 'object' ? creator._id : creator;

  // Get member IDs for filtering
  const memberIds = useMemo(() => 
    members.map(m => m._id || m.id),
    [members]
  );

  // Filter members based on search
  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) return members;
    return members.filter(member =>
      member.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [members, searchQuery]);

  // Available users to add (not already members)
  const availableUsers = useMemo(() => {
    return allUsers.filter(user => {
      const userId = user._id || user.id;
      return userId !== currentUserId && !memberIds.includes(userId);
    }).filter(user =>
      user.username?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allUsers, memberIds, currentUserId, searchQuery]);

  // Check if a member is admin
  const isMemberAdmin = (member) => {
    const memberId = member._id || member.id;
    return admins.some(a => (a._id || a) === memberId);
  };

  // Check if a member is creator
  const isMemberCreator = (member) => {
    const memberId = member._id || member.id;
    return memberId === creatorId;
  };

  // Check if member is online
  const isOnline = (member) => {
    const memberId = member._id || member.id;
    return onlineUsers.includes(memberId);
  };

  // Get avatar color based on name
  const getAvatarColor = (name) => {
    const colors = [
      'from-red-400 to-red-600',
      'from-blue-400 to-blue-600',
      'from-green-400 to-green-600',
      'from-yellow-400 to-yellow-600',
      'from-purple-400 to-purple-600',
      'from-pink-400 to-pink-600',
      'from-indigo-400 to-indigo-600',
      'from-teal-400 to-teal-600',
      'from-orange-400 to-orange-600',
      'from-cyan-400 to-cyan-600'
    ];
    const index = name?.charCodeAt(0) % colors.length || 0;
    return colors[index];
  };

  // Toggle user selection for adding
  const toggleUserSelection = (user) => {
    const userId = user._id || user.id;
    setSelectedUsers(prev =>
      prev.find(u => (u._id || u.id) === userId)
        ? prev.filter(u => (u._id || u.id) !== userId)
        : [...prev, user]
    );
  };

  // Handle adding selected members
  const handleAddMembers = async () => {
    if (selectedUsers.length === 0) return;
    
    setIsLoading(true);
    try {
      const userIds = selectedUsers.map(u => u._id || u.id);
      await onAddMembers(userIds);
      setSelectedUsers([]);
      setIsAddingMembers(false);
      setSearchQuery('');
    } catch (error) {
      console.error('Failed to add members:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle removing a member
  const handleRemoveMember = async (memberId) => {
    setActiveMenu(null);
    try {
      await onRemoveMember(memberId);
    } catch (error) {
      console.error('Failed to remove member:', error);
    }
  };

  // Handle making admin
  const handleMakeAdmin = async (memberId) => {
    setActiveMenu(null);
    try {
      await onMakeAdmin(memberId);
    } catch (error) {
      console.error('Failed to make admin:', error);
    }
  };

  // Handle removing admin
  const handleRemoveAdmin = async (memberId) => {
    setActiveMenu(null);
    try {
      await onRemoveAdmin(memberId);
    } catch (error) {
      console.error('Failed to remove admin:', error);
    }
  };

  // Render member item
  const renderMemberItem = (member, index) => {
    const memberId = member._id || member.id;
    const isSelf = memberId === currentUserId;
    const memberIsAdmin = isMemberAdmin(member);
    const memberIsCreator = isMemberCreator(member);
    const memberIsOnline = isOnline(member);
    const canManage = (isAdmin || isCreator) && !isSelf && !memberIsCreator;

    return (
      <div
        key={memberId || index}
        className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
          compact ? 'p-2' : 'p-3'
        } hover:bg-gray-50`}
      >
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <div className={`${compact ? 'w-10 h-10' : 'w-12 h-12'} rounded-full bg-gradient-to-br ${getAvatarColor(member.username)} flex items-center justify-center text-white font-semibold ${compact ? 'text-sm' : 'text-base'}`}>
            {member.username?.[0]?.toUpperCase() || '?'}
          </div>
          {memberIsOnline && (
            <div className={`absolute bottom-0 right-0 ${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} bg-green-500 rounded-full border-2 border-white`} />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`font-medium text-gray-800 truncate ${compact ? 'text-sm' : ''}`}>
              {member.username}
              {isSelf && <span className="text-gray-400 font-normal"> (You)</span>}
            </span>
            
            {/* Badges */}
            <div className="flex items-center gap-1">
              {memberIsCreator && (
                <span className="px-1.5 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-xs font-medium rounded-full flex items-center gap-0.5">
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  Owner
                </span>
              )}
              {memberIsAdmin && !memberIsCreator && (
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-600 text-xs font-medium rounded-full flex items-center gap-0.5">
                  <ShieldCheckIcon className="w-3 h-3" />
                  Admin
                </span>
              )}
            </div>
          </div>
          
          {!compact && (
            <p className="text-sm text-gray-500 truncate">
              {memberIsOnline ? '🟢 Online' : '⚪ Offline'}
              {member.email && ` • ${member.email}`}
            </p>
          )}
        </div>

        {/* Actions Menu */}
        {canManage && (
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMenu(activeMenu === memberId ? null : memberId);
              }}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <EllipsisVerticalIcon className="w-5 h-5 text-gray-400" />
            </button>

            {activeMenu === memberId && (
              <>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setActiveMenu(null)}
                />
                
                {/* Menu */}
                <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20 animate-slide-in">
                  {memberIsAdmin ? (
                    <button
                      onClick={() => handleRemoveAdmin(memberId)}
                      className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                    >
                      <ShieldCheckIcon className="w-4 h-4 text-gray-400" />
                      Remove as Admin
                    </button>
                  ) : (
                    <button
                      onClick={() => handleMakeAdmin(memberId)}
                      className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                    >
                      <ShieldCheckIcon className="w-4 h-4 text-blue-500" />
                      Make Admin
                    </button>
                  )}
                  
                  <div className="border-t border-gray-100 my-1" />
                  
                  <button
                    onClick={() => handleRemoveMember(memberId)}
                    className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4" />
                    Remove from Group
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // Render user item for adding
  const renderUserItem = (user) => {
    const userId = user._id || user.id;
    const isSelected = selectedUsers.find(u => (u._id || u.id) === userId);
    const userIsOnline = onlineUsers.includes(userId);

    return (
      <div
        key={userId}
        onClick={() => toggleUserSelection(user)}
        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
          isSelected 
            ? 'bg-blue-50 border-2 border-blue-200' 
            : 'hover:bg-gray-50 border-2 border-transparent'
        }`}
      >
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(user.username)} flex items-center justify-center text-white font-semibold text-sm`}>
            {user.username?.[0]?.toUpperCase() || '?'}
          </div>
          {userIsOnline && (
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-800 truncate">{user.username}</p>
          <p className="text-sm text-gray-500">
            {userIsOnline ? '🟢 Online' : '⚪ Offline'}
          </p>
        </div>

        {/* Checkbox */}
        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
          isSelected 
            ? 'bg-blue-500 border-blue-500' 
            : 'border-gray-300'
        }`}>
          {isSelected && <CheckIcon className="w-4 h-4 text-white" />}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          {isAddingMembers && (
            <button
              onClick={() => {
                setIsAddingMembers(false);
                setSelectedUsers([]);
                setSearchQuery('');
              }}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-gray-500" />
            </button>
          )}
          <h3 className="text-lg font-semibold text-gray-800">
            {isAddingMembers ? 'Add Members' : `Members (${members.length})`}
          </h3>
        </div>
        
        <div className="flex items-center gap-2">
          {!isAddingMembers && isAdmin && (
            <button
              onClick={() => setIsAddingMembers(true)}
              className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
            >
              <UserPlusIcon className="w-4 h-4" />
              Add
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <XMarkIcon className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-100">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAddingMembers ? "Search users to add..." : "Search members..."}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-200 rounded-full"
            >
              <XMarkIcon className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* Selected Users (when adding) */}
      {isAddingMembers && selectedUsers.length > 0 && (
        <div className="p-4 border-b border-gray-100">
          <p className="text-sm text-gray-500 mb-2">
            Selected ({selectedUsers.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {selectedUsers.map(user => (
              <div
                key={user._id || user.id}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full"
              >
                <span className="text-sm font-medium">{user.username}</span>
                <button
                  onClick={() => toggleUserSelection(user)}
                  className="hover:text-blue-900 transition-colors"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto p-2">
        {isAddingMembers ? (
          // Available users list
          availableUsers.length > 0 ? (
            <div className="space-y-1">
              {availableUsers.map(user => renderUserItem(user))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <UserPlusIcon className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">
                {searchQuery 
                  ? 'No users found matching your search'
                  : 'No more users to add'
                }
              </p>
            </div>
          )
        ) : (
          // Members list
          filteredMembers.length > 0 ? (
            <div className="space-y-1">
              {/* Sort: Creator first, then admins, then others */}
              {filteredMembers
                .sort((a, b) => {
                  const aId = a._id || a.id;
                  const bId = b._id || b.id;
                  
                  // Creator first
                  if (aId === creatorId) return -1;
                  if (bId === creatorId) return 1;
                  
                  // Then admins
                  const aIsAdmin = isMemberAdmin(a);
                  const bIsAdmin = isMemberAdmin(b);
                  if (aIsAdmin && !bIsAdmin) return -1;
                  if (!aIsAdmin && bIsAdmin) return 1;
                  
                  // Then alphabetically
                  return (a.username || '').localeCompare(b.username || '');
                })
                .map((member, index) => renderMemberItem(member, index))
              }
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <p className="text-gray-500">
                {searchQuery 
                  ? 'No members found matching your search'
                  : 'No members in this group'
                }
              </p>
            </div>
          )
        )}
      </div>

      {/* Add Button (when adding members) */}
      {isAddingMembers && (
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleAddMembers}
            disabled={selectedUsers.length === 0 || isLoading}
            className="w-full py-3 px-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Adding...
              </>
            ) : (
              <>
                <UserPlusIcon className="w-5 h-5" />
                Add {selectedUsers.length} Member{selectedUsers.length !== 1 ? 's' : ''}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default MemberList;