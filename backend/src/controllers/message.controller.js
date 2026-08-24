const Group = require('../models/Group');
const Message = require('../models/Message');
const { validateMessagePayload } = require('../utils/messageValidation');

async function getMessages(req, res) {
  const { groupId } = req.params;
  const { before, limit = 30 } = req.query;

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  const query = { group: groupId };
  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }

  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 30, 100))
    .populate('sender', 'name avatarUrl');

  res.json({ messages: messages.reverse() });
}

async function createMessage(req, res) {
  const { groupId } = req.params;
  const { type, text, problem, solution } = req.body || {};

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  const validationError = validateMessagePayload({ type, text, problem, solution });
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const message = await Message.create({
    group: groupId,
    sender: req.user._id,
    type,
    text: type === 'text' ? text.trim() : '',
    problem: type === 'problem' || type === 'solution' ? problem : null,
    solution: type === 'solution' ? solution : null,
  });

  const populated = await message.populate('sender', 'name avatarUrl');

  const io = req.app.get('io');
  if (io) {
    io.to(`group:${groupId}`).emit('message:new', populated.toClientJSON());
  }

  res.status(201).json({ message: populated.toClientJSON() });
}

module.exports = { getMessages, createMessage };
