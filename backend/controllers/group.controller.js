// controllers/group.controller.js
import Group from "../models/Group.js";
import Message from "../models/Message.js";
import { getIO } from "../socket.js";

// Create group
export const createGroup = async (req, res) => {
  try {
    const { name, description, members = [], avatar } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Group name must be at least 2 characters'
      });
    }

    // Ensure creator is in members and admins
    const memberIds = [...new Set([req.userId, ...members])];

    const group = await Group.create({
      name: name.trim(),
      description: description?.trim() || '',
      avatar,
      creator: req.userId,
      admins: [req.userId],
      members: memberIds
    });

    // Populate the group data
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`✅ Group created: ${name} by ${req.user.username}`);

    // Notify all members about new group
    const io = getIO();
    if (io) {
      memberIds.forEach(memberId => {
        if (memberId.toString() !== req.userId.toString()) {
          io.to(`user:${memberId}`).emit('added_to_group', group);
        }
      });
    }

    res.status(201).json(group);
  } catch (error) {
    console.error('❌ Create group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating group'
    });
  }
};

// Get user's groups
export const getGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      members: req.userId
    })
    .populate('creator', 'username email avatar')
    .populate('admins', 'username email avatar')
    .populate('members', 'username email avatar status lastSeen')
    .populate({
      path: 'lastMessage',
      populate: {
        path: 'sender',
        select: 'username'
      }
    })
    .sort({ lastActivity: -1 });

    console.log(`📁 Found ${groups.length} groups for user`);
    
    res.json(groups);
  } catch (error) {
    console.error('❌ Get groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching groups'
    });
  }
};

// Get group by ID
export const getGroupById = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('creator', 'username email avatar')
      .populate('admins', 'username email avatar')
      .populate('members', 'username email avatar status lastSeen')
      .populate({
        path: 'lastMessage',
        populate: {
          path: 'sender',
          select: 'username'
        }
      });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is a member
    if (!group.isMember(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group'
      });
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Get group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching group'
    });
  }
};

// Update group
export const updateGroup = async (req, res) => {
  try {
    const { name, description, avatar, settings } = req.body;
    
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is admin
    if (!group.isAdmin(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only admins can update group info'
      });
    }

    // Update fields
    if (name) group.name = name.trim();
    if (description !== undefined) group.description = description.trim();
    if (avatar !== undefined) group.avatar = avatar;
    if (settings) group.settings = { ...group.settings, ...settings };

    await group.save();

    // Populate and return
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`📝 Group updated: ${group.name}`);

    // Notify members
    const io = getIO();
    if (io) {
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Update group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating group'
    });
  }
};

// Delete group
export const deleteGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Only creator can delete
    if (!group.isCreator(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only the group creator can delete the group'
      });
    }

    const memberIds = group.members.map(m => m.toString());
    const groupId = group._id;

    // Delete all group messages
    await Message.deleteMany({ group: groupId });

    // Delete the group
    await Group.findByIdAndDelete(groupId);

    console.log(`🗑️ Group deleted: ${group.name}`);

    // Notify members
    const io = getIO();
    if (io) {
      memberIds.forEach(memberId => {
        io.to(`user:${memberId}`).emit('group_deleted', groupId);
      });
    }

    res.json({
      success: true,
      message: 'Group deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting group'
    });
  }
};

// Add members to group
export const addMembers = async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide user IDs to add'
      });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check permissions
    const canAdd = group.isAdmin(req.userId) || 
                   (!group.settings.onlyAdminsCanAddMembers && group.isMember(req.userId));
    
    if (!canAdd) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to add members'
      });
    }

    // Add new members (avoid duplicates)
    const existingMemberIds = group.members.map(m => m.toString());
    const newMemberIds = userIds.filter(id => !existingMemberIds.includes(id));

    group.members.push(...newMemberIds);
    await group.save();

    // Populate and return
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`➕ Added ${newMemberIds.length} members to group: ${group.name}`);

    // Notify new members
    const io = getIO();
    if (io) {
      newMemberIds.forEach(memberId => {
        io.to(`user:${memberId}`).emit('added_to_group', group);
      });
      
      // Notify existing members about update
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Add members error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding members'
    });
  }
};

// Remove member from group
export const removeMember = async (req, res) => {
  try {
    const { userId } = req.params;

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Check if user is admin
    if (!group.isAdmin(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only admins can remove members'
      });
    }

    // Cannot remove the creator
    if (group.isCreator(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Cannot remove the group creator'
      });
    }

    // Remove from members and admins
    group.members = group.members.filter(m => m.toString() !== userId);
    group.admins = group.admins.filter(a => a.toString() !== userId);
    
    await group.save();

    // Populate and return
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`➖ Removed member from group: ${group.name}`);

    // Notify removed user
    const io = getIO();
    if (io) {
      io.to(`user:${userId}`).emit('removed_from_group', group._id);
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Remove member error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing member'
    });
  }
};

// Leave group
export const leaveGroup = async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Creator cannot leave (must delete or transfer ownership)
    if (group.isCreator(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Creator cannot leave the group. Delete the group or transfer ownership first.'
      });
    }

    // Remove user from members and admins
    group.members = group.members.filter(m => m.toString() !== req.userId);
    group.admins = group.admins.filter(a => a.toString() !== req.userId);
    
    await group.save();

    console.log(`👋 User left group: ${group.name}`);

    // Notify remaining members
    const io = getIO();
    if (io) {
      await group.populate([
        { path: 'creator', select: 'username email avatar' },
        { path: 'admins', select: 'username email avatar' },
        { path: 'members', select: 'username email avatar status lastSeen' }
      ]);
      
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json({
      success: true,
      message: 'You have left the group'
    });
  } catch (error) {
    console.error('❌ Leave group error:', error);
    res.status(500).json({
      success: false,
      message: 'Error leaving group'
    });
  }
};

// Make admin
export const makeAdmin = async (req, res) => {
  try {
    const { userId } = req.params;

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Only creator or admins can make admins
    if (!group.isAdmin(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only admins can manage admin roles'
      });
    }

    // User must be a member
    if (!group.isMember(userId)) {
      return res.status(400).json({
        success: false,
        message: 'User is not a member of this group'
      });
    }

    // Check if already admin
    if (group.isAdmin(userId)) {
      return res.status(400).json({
        success: false,
        message: 'User is already an admin'
      });
    }

    group.admins.push(userId);
    await group.save();

    // Populate and return
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`👑 Made user admin in group: ${group.name}`);

    // Notify
    const io = getIO();
    if (io) {
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Make admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Error making admin'
    });
  }
};

// Remove admin
export const removeAdmin = async (req, res) => {
  try {
    const { userId } = req.params;

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found'
      });
    }

    // Only creator can remove admins
    if (!group.isCreator(req.userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only the creator can remove admins'
      });
    }

    // Cannot remove creator from admins
    if (group.isCreator(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Cannot remove creator from admins'
      });
    }

    group.admins = group.admins.filter(a => a.toString() !== userId);
    await group.save();

    // Populate and return
    await group.populate([
      { path: 'creator', select: 'username email avatar' },
      { path: 'admins', select: 'username email avatar' },
      { path: 'members', select: 'username email avatar status lastSeen' }
    ]);

    console.log(`👤 Removed admin in group: ${group.name}`);

    // Notify
    const io = getIO();
    if (io) {
      io.to(`group:${group._id}`).emit('group_updated', group);
    }

    res.json(group);
  } catch (error) {
    console.error('❌ Remove admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing admin'
    });
  }
};