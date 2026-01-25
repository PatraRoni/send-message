// MemberListModal.jsx
import { useState } from 'react';
import MemberList from './MemberList';

const MemberListModal = ({ isOpen, onClose, group, currentUser, onlineUsers, allUsers, ...handlers }) => {
  if (!isOpen) return null;

  const currentUserId = currentUser?.id || currentUser?._id;
  const isAdmin = group.admins?.some(a => (a._id || a) === currentUserId);
  const isCreator = (group.creator?._id || group.creator) === currentUserId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] overflow-hidden">
        <MemberList
          members={group.members}
          admins={group.admins}
          creator={group.creator}
          currentUser={currentUser}
          onlineUsers={onlineUsers}
          allUsers={allUsers}
          isAdmin={isAdmin}
          isCreator={isCreator}
          onClose={onClose}
          {...handlers}
        />
      </div>
    </div>
  );
};

export default MemberListModal;