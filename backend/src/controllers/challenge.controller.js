const Challenge = require('../models/Challenge');
const Group = require('../models/Group');
const Message = require('../models/Message');
const { analyzeComplexity } = require('../services/geminiComplexity');
const { rankParticipants, computeWinner } = require('../utils/challengeRanking');
const { parseProblemIdentifier } = require('../utils/parseProblemIdentifier');

function toClientJSON(challenge) {
  return {
    id: challenge._id,
    group: challenge.group,
    createdBy: challenge.createdBy,
    title: challenge.title,
    problem: challenge.problem,
    durationMinutes: challenge.durationMinutes,
    postedAt: challenge.postedAt,
    status: challenge.status,
    closedAt: challenge.closedAt,
    winner: challenge.winner,
    participants: challenge.participants,
    ranking: challenge.status === 'closed' ? rankParticipants(challenge.participants) : null,
  };
}

// Creating a challenge does two things: it makes the Challenge document,
// and it posts a lightweight 'challenge' message into the group's chat so
// it appears in the normal timeline (same pattern as pins/solutions) —
// with a reference back to the challenge for the live card to render from.
async function createChallenge(req, res) {
  const { groupId } = req.params;
  const { title, problem, durationMinutes } = req.body || {};

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  if (!title?.trim()) return res.status(400).json({ error: 'A challenge title is required' });
  if (!problem?.title || !problem?.url || !problem?.platform) {
    return res.status(400).json({ error: 'A problem (platform, title, link) is required' });
  }
  if (problem.platform !== 'gfg' && !parseProblemIdentifier(problem)) {
    return res.status(400).json({
      error:
        `Could not recognize that as a ${problem.platform} problem link — automatic timing needs ` +
        'a direct problem URL',
    });
  }

  const challenge = await Challenge.create({
    group: groupId,
    createdBy: req.user._id,
    title: title.trim(),
    problem,
    durationMinutes: durationMinutes || null,
  });

  const message = await Message.create({
    group: groupId,
    sender: req.user._id,
    type: 'challenge',
    challenge: challenge._id,
  });
  const populatedMessage = await message.populate('sender', 'name avatarUrl');

  const io = req.app.get('io');
  if (io) {
    io.to(`group:${groupId}`).emit('message:new', populatedMessage.toClientJSON());
  }

  res.status(201).json({ challenge: toClientJSON(challenge) });
}

async function getChallenge(req, res) {
  const challenge = await Challenge.findById(req.params.challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });

  const group = await Group.findById(challenge.group);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  res.json({ challenge: toClientJSON(challenge) });
}

function broadcastChallengeUpdate(req, challenge) {
  const io = req.app.get('io');
  if (io) {
    io.to(`group:${challenge.group}`).emit('challenge:update', toClientJSON(challenge));
  }
}

// Starts (or, if already started, just returns) this person's personal
// timer. Idempotent on purpose — clicking Start twice must not reset an
// already-running clock.
async function startChallenge(req, res) {
  const challenge = await Challenge.findById(req.params.challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  if (challenge.status !== 'open') return res.status(400).json({ error: 'This challenge is closed' });

  const group = await Group.findById(challenge.group);
  if (!group || !group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  const existing = challenge.getParticipant(req.user._id);
  if (existing) {
    return res.json({ challenge: toClientJSON(challenge) });
  }

  const isGfg = challenge.problem.platform === 'gfg';
  challenge.participants.push({
    user: req.user._id,
    status: 'pending',
    startedAt: new Date(),
    platformVerified: !isGfg,
  });
  await challenge.save();

  broadcastChallengeUpdate(req, challenge);
  res.json({ challenge: toClientJSON(challenge) });
}

// GfG-only manual path: since there's no submission API to poll, the
// person confirms it themselves. Marked platformVerified: false throughout
// so the UI can flag it as self-reported rather than platform-confirmed.
async function markSolvedManually(req, res) {
  const challenge = await Challenge.findById(req.params.challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  if (challenge.problem.platform !== 'gfg') {
    return res.status(400).json({ error: 'Manual solve confirmation is only for GeeksforGeeks challenges' });
  }

  const participant = challenge.getParticipant(req.user._id);
  if (!participant) return res.status(400).json({ error: 'Start the challenge before marking it solved' });
  if (participant.status !== 'pending') {
    return res.status(400).json({ error: 'This challenge is not awaiting a solve for you' });
  }

  const now = new Date();
  participant.status = 'solved_awaiting_code';
  participant.solvedAt = now;
  participant.timeTakenSeconds = Math.max(0, (now - participant.startedAt) / 1000);
  await challenge.save();

  broadcastChallengeUpdate(req, challenge);
  res.json({ challenge: toClientJSON(challenge) });
}

// Called once the person has code to submit (after their solve was
// detected automatically, or after a manual GfG confirmation). Triggers
// the Gemini complexity check synchronously — a single classification call
// is fast enough not to need a background job of its own.
async function submitCode(req, res) {
  const { code, language } = req.body || {};
  if (!code?.trim()) return res.status(400).json({ error: 'Code is required' });

  const challenge = await Challenge.findById(req.params.challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });

  const participant = challenge.getParticipant(req.user._id);
  if (!participant) return res.status(400).json({ error: 'You have not started this challenge' });
  if (participant.status !== 'solved_awaiting_code') {
    return res.status(400).json({ error: 'No solve is awaiting code from you right now' });
  }

  const result = await analyzeComplexity(code, language);

  participant.code = code;
  participant.language = language || null;
  participant.complexity = result.complexity;
  participant.complexityJustification = result.justification;
  participant.complexityError = result.error;
  participant.status = 'complete';
  await challenge.save();

  broadcastChallengeUpdate(req, challenge);
  res.json({ challenge: toClientJSON(challenge) });
}

async function closeChallenge(req, res) {
  const challenge = await Challenge.findById(req.params.challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
  if (challenge.status === 'closed') return res.json({ challenge: toClientJSON(challenge) });

  const group = await Group.findById(challenge.group);
  if (!group) return res.status(404).json({ error: 'Group not found' });

  const isCreator = challenge.createdBy.toString() === req.user._id.toString();
  const isAdmin = group.isAdmin(req.user._id);
  if (!isCreator && !isAdmin) {
    return res.status(403).json({ error: 'Only the challenge creator or a group admin can close it' });
  }

  challenge.participants.forEach((entry) => {
    if (entry.status === 'pending' || entry.status === 'solved_awaiting_code') {
      entry.status = 'timed_out';
    }
  });
  challenge.status = 'closed';
  challenge.closedAt = new Date();
  challenge.winner = computeWinner(challenge.participants);
  await challenge.save();

  broadcastChallengeUpdate(req, challenge);
  res.json({ challenge: toClientJSON(challenge) });
}

module.exports = {
  createChallenge,
  getChallenge,
  startChallenge,
  markSolvedManually,
  submitCode,
  closeChallenge,
  toClientJSON,
};
