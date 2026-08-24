const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
    lastReadAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const joinRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    groupCode: { type: String, required: true, unique: true, index: true },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: { type: [memberSchema], default: [] },
    pendingRequests: { type: [joinRequestSchema], default: [] },
  },
  { timestamps: true }
);

function refMatchesId(ref, userId) {
  if (!ref) return false;
  const refId = ref._id ? ref._id : ref;
  return refId.toString() === userId.toString();
}

groupSchema.methods.isMember = function isMember(userId) {
  return this.members.some((m) => refMatchesId(m.user, userId));
};

groupSchema.methods.isAdmin = function isAdmin(userId) {
  return refMatchesId(this.admin, userId);
};

groupSchema.methods.hasPendingRequest = function hasPendingRequest(userId) {
  return this.pendingRequests.some((r) => refMatchesId(r.user, userId));
};

groupSchema.methods.getMember = function getMember(userId) {
  return this.members.find((m) => refMatchesId(m.user, userId));
};

groupSchema.methods.toSummaryJSON = function toSummaryJSON(userId) {
  return {
    id: this._id,
    name: this.name,
    description: this.description,
    groupCode: this.groupCode,
    memberCount: this.members.length,
    role: this.isAdmin(userId) ? 'admin' : 'member',
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Group', groupSchema);
