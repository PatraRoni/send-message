// models/Group.js
import mongoose from "mongoose";

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true,
    minlength: [2, 'Group name must be at least 2 characters'],
    maxlength: [50, 'Group name cannot exceed 50 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters'],
    default: ''
  },
  avatar: {
    type: String,
    default: null
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  members: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  settings: {
    onlyAdminsCanPost: {
      type: Boolean,
      default: false
    },
    onlyAdminsCanEditInfo: {
      type: Boolean,
      default: true
    },
    onlyAdminsCanAddMembers: {
      type: Boolean,
      default: false
    }
  },
  lastMessage: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
groupSchema.index({ members: 1 });
groupSchema.index({ name: 'text', description: 'text' });
groupSchema.index({ lastActivity: -1 });

// Virtual for member count
groupSchema.virtual('memberCount').get(function() {
  return this.members?.length || 0;
});

// Ensure virtuals are included in JSON
groupSchema.set('toJSON', { virtuals: true });
groupSchema.set('toObject', { virtuals: true });

// Methods
groupSchema.methods.isAdmin = function(userId) {
  const id = userId.toString();
  return this.admins.some(admin => admin.toString() === id) ||
         this.creator.toString() === id;
};

groupSchema.methods.isMember = function(userId) {
  const id = userId.toString();
  return this.members.some(member => member.toString() === id);
};

groupSchema.methods.isCreator = function(userId) {
  return this.creator.toString() === userId.toString();
};

const Group = mongoose.model("Group", groupSchema);
export default Group;