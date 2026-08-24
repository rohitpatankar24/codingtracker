const mongoose = require('mongoose');

const problemRefSchema = new mongoose.Schema(
  {
    platform: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    difficulty: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const solutionSchema = new mongoose.Schema(
  {
    language: { type: String, trim: true, default: 'plaintext' },
    code: { type: String, required: true },
    explanation: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    type: { type: String, enum: ['text', 'problem', 'solution', 'challenge'], default: 'text', required: true },

    text: { type: String, trim: true, default: '' },
    problem: { type: problemRefSchema, default: null },
    solution: { type: solutionSchema, default: null },

    // Only set when type === 'challenge' — the live challenge card renders
    // from this reference rather than duplicating challenge state into the
    // chat message itself, so there's a single source of truth.
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', default: null },
  },
  { timestamps: true }
);

messageSchema.index({ group: 1, createdAt: -1 });

messageSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: this._id,
    group: this.group,
    sender: this.sender,
    type: this.type,
    text: this.text,
    problem: this.problem,
    solution: this.solution,
    challenge: this.challenge,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Message', messageSchema);
