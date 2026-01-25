// src/components/CreateGroupModal.jsx
import { useState } from 'react';
import { 
  XMarkIcon, 
  MagnifyingGlassIcon,
  UserPlusIcon,
  PhotoIcon,
  CheckIcon
} from '@heroicons/react/24/solid';

const CreateGroupModal = ({ isOpen, onClose, onCreateGroup, users, currentUser }) => {
  const [step, setStep] = useState(1);
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!isOpen) return null;

  const filteredUsers = users.filter(user => {
    const userId = user._id || user.id;
    const currentUserId = currentUser?.id || currentUser?._id;
    return userId !== currentUserId && 
           user.username.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const toggleUser = (user) => {
    const userId = user._id || user.id;
    setSelectedUsers(prev => 
      prev.find(u => (u._id || u.id) === userId)
        ? prev.filter(u => (u._id || u.id) !== userId)
        : [...prev, user]
    );
  };

  const handleCreate = async () => {
    if (!groupName.trim() || selectedUsers.length === 0) return;
    
    setIsCreating(true);
    try {
      await onCreateGroup({
        name: groupName.trim(),
        description: description.trim(),
        members: selectedUsers.map(u => u._id || u.id)
      });
      handleClose();
    } catch (error) {
      console.error('Failed to create group:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setGroupName('');
    setDescription('');
    setSelectedUsers([]);
    setSearchQuery('');
    onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {step === 1 ? 'Create Group' : 'Add Members'}
          </h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {step === 1 ? (
            <div className="space-y-4">
              {/* Group Avatar */}
              <div className="flex justify-center">
                <button className="relative group">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                    <PhotoIcon className="w-10 h-10 text-white" />
                  </div>
                  <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-white text-xs">Add Photo</span>
                  </div>
                </button>
              </div>

              {/* Group Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Enter group name"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  maxLength={50}
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What's this group about?"
                  className="w-full px-4 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  rows={3}
                  maxLength={200}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selected Users */}
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-xl">
                  {selectedUsers.map(user => (
                    <div
                      key={user._id || user.id}
                      className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full"
                    >
                      <span className="text-sm font-medium">{user.username}</span>
                      <button
                        onClick={() => toggleUser(user)}
                        className="hover:text-blue-900"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Search */}
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search users..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* User List */}
              <div className="max-h-60 overflow-y-auto space-y-1">
                {filteredUsers.length === 0 ? (
                  <p className="text-center text-gray-500 py-4">No users found</p>
                ) : (
                  filteredUsers.map(user => {
                    const isSelected = selectedUsers.find(
                      u => (u._id || u.id) === (user._id || user.id)
                    );
                    
                    return (
                      <div
                        key={user._id || user.id}
                        onClick={() => toggleUser(user)}
                        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${getAvatarColor(user.username)}`}>
                          {user.username[0].toUpperCase()}
                        </div>
                        <span className="flex-1 font-medium text-gray-800">
                          {user.username}
                        </span>
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                          isSelected 
                            ? 'bg-blue-500 border-blue-500' 
                            : 'border-gray-300'
                        }`}>
                          {isSelected && <CheckIcon className="w-4 h-4 text-white" />}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-gray-100">
          {step === 2 && (
            <button
              onClick={() => setStep(1)}
              className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
            >
              Back
            </button>
          )}
          
          {step === 1 ? (
            <button
              onClick={() => setStep(2)}
              disabled={!groupName.trim()}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <UserPlusIcon className="w-5 h-5" />
              Add Members
            </button>
          ) : (
            <button
              onClick={handleCreate}
              disabled={selectedUsers.length === 0 || isCreating}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed"
            >
              {isCreating ? 'Creating...' : `Create Group (${selectedUsers.length})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateGroupModal;