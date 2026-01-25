// src/components/GroupInfo.jsx
import { useState } from 'react';
import {
  XMarkIcon,
  UserPlusIcon,
  ArrowRightOnRectangleIcon,
  TrashIcon,
  PencilIcon,
  ShieldCheckIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/solid';

const GroupInfo = ({ 
  group, 
  currentUser, 
  onClose, 
  onAddMembers,
  onRemoveMember,
  onLeaveGroup,
  onDeleteGroup,
  onMakeAdmin,
  onRemoveAdmin,
  onUpdateGroup,
  onlineUsers 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(group?.name || '');
  const [description, setDescription] = useState(group?.description || '');
  const [memberMenu, setMemberMenu] = useState(null);

  if (!group) return null;

  const currentUserId = currentUser?.id || currentUser?._id;
  const isAdmin = group.admins?.some(a => (a._id || a) === currentUserId);
  const isCreator = (group.creator?._id || group.creator) === currentUserId;

  const getAvatarColor = (name) => {
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
      'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'
    ];
    const index = name?.charCodeAt(0) % colors.length || 0;
    return colors[index];
  };

  const handleSave = async () => {
    if (name.trim()) {
      await onUpdateGroup({ name: name.trim(), description: description.trim() });
      setIsEditing(false);
    }
  };

  const isMemberAdmin = (member) => {
    const memberId = member._id || member.id;
    return group.admins?.some(a => (a._id || a) === memberId);
  };

  const isMemberCreator = (member) => {
    const memberId = member._id || member.id;
    return (group.creator?._id || group.creator) === memberId;
  };

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <h2 className="text-lg font-bold text-gray-800">Group Info</h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <XMarkIcon className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Group Details */}
        <div className="p-6 text-center border-b border-gray-100">
          <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
            {group.name?.[0]?.toUpperCase()}
          </div>
          
          {isEditing ? (
            <div className="space-y-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 bg-gray-100 rounded-lg text-center font-semibold"
                placeholder="Group name"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-2 bg-gray-100 rounded-lg text-center text-sm resize-none"
                placeholder="Description"
                rows={2}
              />
              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-gray-100 rounded-lg text-gray-600 hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              <h3 className="text-xl font-bold text-gray-800 mb-1">
                {group.name}
                {isAdmin && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="ml-2 p-1 text-gray-400 hover:text-gray-600"
                  >
                    <PencilIcon className="w-4 h-4" />
                  </button>
                )}
              </h3>
              {group.description && (
                <p className="text-gray-500 text-sm">{group.description}</p>
              )}
              <p className="text-gray-400 text-sm mt-2">
                {group.members?.length || 0} members
              </p>
            </>
          )}
        </div>

        {/* Members */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-800">Members</h4>
            {isAdmin && (
              <button
                onClick={onAddMembers}
                className="flex items-center gap-1 text-sm text-blue-500 hover:text-blue-600"
              >
                <UserPlusIcon className="w-4 h-4" />
                Add
              </button>
            )}
          </div>

          <div className="space-y-2">
            {group.members?.map(member => {
              const memberId = member._id || member.id;
              const isOnline = onlineUsers.includes(memberId);
              const isSelf = memberId === currentUserId;
              const memberIsAdmin = isMemberAdmin(member);
              const memberIsCreator = isMemberCreator(member);

              return (
                <div
                  key={memberId}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                >
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${getAvatarColor(member.username)}`}>
                      {member.username?.[0]?.toUpperCase()}
                    </div>
                    {isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800 truncate">
                        {member.username}
                        {isSelf && ' (You)'}
                      </span>
                      {memberIsCreator && (
                        <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs rounded-full">
                          Creator
                        </span>
                      )}
                      {memberIsAdmin && !memberIsCreator && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                          Admin
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Member Actions */}
                  {isAdmin && !isSelf && !memberIsCreator && (
                    <div className="relative">
                      <button
                        onClick={() => setMemberMenu(memberMenu === memberId ? null : memberId)}
                        className="p-2 hover:bg-gray-100 rounded-full"
                      >
                        <EllipsisVerticalIcon className="w-5 h-5 text-gray-400" />
                      </button>

                      {memberMenu === memberId && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-10">
                          {memberIsAdmin ? (
                            <button
                              onClick={() => {
                                onRemoveAdmin(memberId);
                                setMemberMenu(null);
                              }}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                              <ShieldCheckIcon className="w-4 h-4" />
                              Remove admin
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                onMakeAdmin(memberId);
                                setMemberMenu(null);
                              }}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                              <ShieldCheckIcon className="w-4 h-4" />
                              Make admin
                            </button>
                          )}
                          <button
                            onClick={() => {
                              onRemoveMember(memberId);
                              setMemberMenu(null);
                            }}
                            className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <XMarkIcon className="w-4 h-4" />
                            Remove from group
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-100 space-y-2">
        <button
          onClick={onLeaveGroup}
          className="w-full py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
        >
          <ArrowRightOnRectangleIcon className="w-5 h-5" />
          Leave Group
        </button>
        
        {isCreator && (
          <button
            onClick={onDeleteGroup}
            className="w-full py-3 px-4 bg-red-50 text-red-600 rounded-xl font-medium hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
          >
            <TrashIcon className="w-5 h-5" />
            Delete Group
          </button>
        )}
      </div>
    </div>
  );
};

export default GroupInfo;