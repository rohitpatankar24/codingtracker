const mongoose = require('mongoose');

const problemRefSchema = new mongoose.Schema(
  {
    platform: { type: String, required: true, trim: true }, // 'codeforces' | 'leetcode' | 'gfg'
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    difficulty: { type: String, trim: true, default: null },
  },
  { _id: false }
);

// One entry per person who clicked "Start" on the challenge.
//
// status flow:
//   pending             -> clicked Start, platform-verified timer running
//   solved_awaiting_code -> verdict detected (or manually confirmed for GfG),
//                           timer stopped, waiting for them to submit their code
//   complete            -> code submitted and Gemini has assigned a complexity
//   timed_out           -> challenge closed before they reached "complete"
const participantSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'solved_awaiting_code', 'complete', 'timed_out'],
      default: 'pending',
    },
    startedAt: { type: Date, required: true },
    solvedAt: { type: Date, default: null },
    timeTakenSeconds: { type: Number, default: null },

    // true only when solvedAt came from polling the platform's own API
    // (Codeforces, or best-effort LeetCode). false for GfG's manual
    // self-report flow — surfaced in the UI so a manual entry is never
    // presented with the same confidence as a platform-verified one.
    platformVerified: { type: Boolean, default: false },

    code: { type: String, default: null },
    language: { type: String, default: null },
    complexity: { type: String, default: null },
    complexityJustification: { type: String, default: null },
    complexityError: { type: String, default: null },
  },
  { _id: false }
);

const challengeSchema = new mongoose.Schema(
  {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    problem: { type: problemRefSchema, required: true },

    // null = stays open until the creator/an admin closes it manually.
    durationMinutes: { type: Number, default: null },

    postedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    closedAt: { type: Date, default: null },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    participants: { type: [participantSchema], default: [] },
  },
  { timestamps: true }
);

challengeSchema.methods.getParticipant = function getParticipant(userId) {
  return this.participants.find((entry) => entry.user.toString() === userId.toString());
};

challengeSchema.methods.isExpired = function isExpired() {
  if (!this.durationMinutes) return false;
  const deadline = new Date(this.postedAt.getTime() + this.durationMinutes * 60000);
  return Date.now() > deadline.getTime();
};

module.exports = mongoose.model('Challenge', challengeSchema);
