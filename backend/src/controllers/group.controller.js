const Group = require('../models/Group');
const Message = require('../models/Message');
const generateGroupCode = require('../utils/generateGroupCode');
const { DIFFICULTY_WEIGHTS, computeWeightedScore } = require('../utils/scoring');

async function createUniqueGroupCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateGroupCode();
    // eslint-disable-next-line no-await-in-loop
    const existing = await Group.findOne({ groupCode: code }).lean();
    if (!existing) return code;
  }
  throw new Error('Could not generate a unique group code, please retry');
}

async function createGroup(req, res) {
  const { name, description } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Group name is required' });
  }

  const groupCode = await createUniqueGroupCode();

  const group = await Group.create({
    name: name.trim(),
    description: (description || '').trim(),
    groupCode,
    admin: req.user._id,
    members: [{ user: req.user._id, role: 'admin' }],
  });

  res.status(201).json({ group: group.toSummaryJSON(req.user._id) });
}

async function listMyGroups(req, res) {
  const groups = await Group.find({ 'members.user': req.user._id }).sort({ createdAt: -1 });

  const groupsWithUnread = await Promise.all(
    groups.map(async (g) => {
      const member = g.getMember(req.user._id);
      const unreadCount = await Message.countDocuments({
        group: g._id,
        createdAt: { $gt: member.lastReadAt },
        sender: { $ne: req.user._id },
      });
      return { ...g.toSummaryJSON(req.user._id), unreadCount };
    })
  );

  res.json({ groups: groupsWithUnread });
}

async function getGroup(req, res) {
  const group = await Group.findById(req.params.groupId)
    .populate('members.user', 'name email avatarUrl')
    .populate('admin', 'name email avatarUrl');

  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  res.json({
    group: {
      id: group._id,
      name: group.name,
      description: group.description,
      groupCode: group.groupCode,
      admin: group.admin,
      members: group.members,
      role: group.isAdmin(req.user._id) ? 'admin' : 'member',
      createdAt: group.createdAt,
    },
  });
}

async function requestToJoin(req, res) {
  const { groupCode } = req.body;
  if (!groupCode || !groupCode.trim()) {
    return res.status(400).json({ error: 'Group code is required' });
  }

  const group = await Group.findOne({ groupCode: groupCode.trim().toUpperCase() });
  if (!group) return res.status(404).json({ error: 'No group found with that code' });

  if (group.isMember(req.user._id)) {
    return res.status(409).json({ error: 'You are already a member of this group' });
  }
  if (group.hasPendingRequest(req.user._id)) {
    return res.status(409).json({ error: 'You already have a pending request for this group' });
  }

  group.pendingRequests.push({ user: req.user._id });
  await group.save();

  res.status(202).json({ message: 'Join request sent — waiting on the group admin to approve it' });
}

async function listJoinRequests(req, res) {
  const group = await Group.findById(req.params.groupId).populate(
    'pendingRequests.user',
    'name email avatarUrl'
  );
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isAdmin(req.user._id)) {
    return res.status(403).json({ error: 'Only the group admin can view join requests' });
  }

  res.json({ requests: group.pendingRequests });
}

async function decideJoinRequest(req, res) {
  const { groupId, userId } = req.params;
  const { decision } = req.body;

  if (!['approve', 'reject'].includes(decision)) {
    return res.status(400).json({ error: "decision must be 'approve' or 'reject'" });
  }

  const group = await Group.findById(groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isAdmin(req.user._id)) {
    return res.status(403).json({ error: 'Only the group admin can decide join requests' });
  }

  const requestIndex = group.pendingRequests.findIndex((r) => r.user.toString() === userId);
  if (requestIndex === -1) {
    return res.status(404).json({ error: 'No pending request from that user' });
  }

  group.pendingRequests.splice(requestIndex, 1);

  if (decision === 'approve') {
    group.members.push({ user: userId, role: 'member' });
  }

  await group.save();

  res.json({ message: `Request ${decision}d` });
}

async function leaveGroup(req, res) {
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  const isAdmin = group.isAdmin(req.user._id);
  const otherMembers = group.members.filter(
    (m) => m.user.toString() !== req.user._id.toString()
  );

  if (isAdmin && otherMembers.length === 0) {
    await Message.deleteMany({ group: group._id });
    await group.deleteOne();
    return res.json({ message: 'You were the last member — the group was deleted', deleted: true });
  }

  if (isAdmin) {
    const nextAdmin = otherMembers.reduce((earliest, m) =>
      m.joinedAt < earliest.joinedAt ? m : earliest
    , otherMembers[0]);

    nextAdmin.role = 'admin';
    group.admin = nextAdmin.user;
  }

  group.members = group.members.filter((m) => m.user.toString() !== req.user._id.toString());
  await group.save();

  res.json({ message: 'You left the group', deleted: false });
}

async function getLeaderboard(req, res) {
  const group = await Group.findById(req.params.groupId).populate(
    'members.user',
    'name avatarUrl platforms'
  );

  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!group.isMember(req.user._id)) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  const rows = group.members.map((m) => {
    const platforms = m.user.platforms || {};

    const platformBreakdown = {
      codeforces: platforms.codeforces?.totalSolved ?? null,
      leetcode: platforms.leetcode?.totalSolved ?? null,
      gfg: platforms.gfg?.totalSolved ?? null,
    };
    const totalSolved = Object.values(platformBreakdown).reduce(
      (sum, v) => sum + (typeof v === 'number' ? v : 0),
      0
    );
    const anyConnected = Object.values(platformBreakdown).some((v) => typeof v === 'number');

    const difficultyBreakdown = ['codeforces', 'leetcode', 'gfg'].reduce(
      (acc, key) => {
        const p = platforms[key] || {};
        acc.easy += p.easySolved || 0;
        acc.medium += p.mediumSolved || 0;
        acc.hard += p.hardSolved || 0;
        return acc;
      },
      { easy: 0, medium: 0, hard: 0 }
    );

    const weightedScore = computeWeightedScore(difficultyBreakdown);

    return {
      userId: m.user._id,
      name: m.user.name,
      avatarUrl: m.user.avatarUrl,
      role: m.role,
      totalSolved,
      weightedScore,
      difficultyBreakdown,
      platformBreakdown,
      anyConnected,
    };
  });

  rows.sort((a, b) => {
    if (b.weightedScore !== a.weightedScore) return b.weightedScore - a.weightedScore;
    if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
    return a.name.localeCompare(b.name);
  });

  res.json({ leaderboard: rows, weights: DIFFICULTY_WEIGHTS });
}

async function markAsRead(req, res) {
  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ error: 'Group not found' });

  const member = group.getMember(req.user._id);
  if (!member) {
    return res.status(403).json({ error: 'You are not a member of this group' });
  }

  member.lastReadAt = new Date();
  await group.save();

  res.json({ message: 'Marked as read' });
}

module.exports = {
  createGroup,
  listMyGroups,
  getGroup,
  requestToJoin,
  listJoinRequests,
  decideJoinRequest,
  leaveGroup,
  getLeaderboard,
  markAsRead,
};
