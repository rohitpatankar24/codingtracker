const mongoose = require('mongoose');

const platformStatSchema = new mongoose.Schema(
  {
    handle: { type: String, trim: true, default: null },
    verified: { type: Boolean, default: false },
    totalSolved: { type: Number, default: null },
    easySolved: { type: Number, default: null },
    mediumSolved: { type: Number, default: null },
    hardSolved: { type: Number, default: null },
    rating: { type: Number, default: null },
    lastSyncedAt: { type: Date, default: null },
    lastSyncError: { type: String, default: null },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: null },
    platforms: {
      codeforces: { type: platformStatSchema, default: () => ({}) },
      leetcode: { type: platformStatSchema, default: () => ({}) },
      gfg: { type: platformStatSchema, default: () => ({}) },
    },
  },
  { timestamps: true }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    email: this.email,
    name: this.name,
    avatarUrl: this.avatarUrl,
    platforms: this.platforms,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
