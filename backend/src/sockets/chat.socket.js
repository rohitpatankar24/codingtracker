const { verifyToken } = require('../utils/jwt');
const { validateMessagePayload } = require('../utils/messageValidation');
const User = require('../models/User');
const Group = require('../models/Group');
const Message = require('../models/Message');

const roomName = (groupId) => `group:${groupId}`;

function initChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Missing auth token'));

      const payload = verifyToken(token);
      const user = await User.findById(payload.sub);
      if (!user) return next(new Error('User no longer exists'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  async function joinAllMyGroupRooms(socket) {
    const myGroups = await Group.find({ 'members.user': socket.user._id }, '_id');
    myGroups.forEach((g) => socket.join(roomName(g._id)));
  }

  io.on('connection', async (socket) => {
    try {
      await joinAllMyGroupRooms(socket);
    } catch (err) {
      console.error('Failed to auto-join group rooms on connect:', err.message);
    }

    socket.on('groups:resync', async (_payload, ack) => {
      try {
        await joinAllMyGroupRooms(socket);
        return ack && ack({ ok: true });
      } catch (err) {
        return ack && ack({ ok: false, error: 'Could not resync groups' });
      }
    });

    socket.on('group:join', async ({ groupId }, ack) => {
      try {
        const group = await Group.findById(groupId);
        if (!group || !group.isMember(socket.user._id)) {
          return ack && ack({ ok: false, error: 'Not a member of this group' });
        }
        socket.join(roomName(groupId));
        return ack && ack({ ok: true });
      } catch (err) {
        return ack && ack({ ok: false, error: 'Could not join group room' });
      }
    });

    socket.on('group:leave', ({ groupId }) => {
      socket.leave(roomName(groupId));
    });

    socket.on('message:send', async (payload, ack) => {
      try {
        const { groupId, type, text, problem, solution } = payload || {};

        const group = await Group.findById(groupId);
        if (!group || !group.isMember(socket.user._id)) {
          return ack && ack({ ok: false, error: 'Not a member of this group' });
        }

        if (!['text', 'problem', 'solution'].includes(type)) {
          return ack && ack({ ok: false, error: 'Invalid message type' });
        }

        const validationError = validateMessagePayload({ type, text, problem, solution });
        if (validationError) {
          return ack && ack({ ok: false, error: validationError });
        }

        const message = await Message.create({
          group: groupId,
          sender: socket.user._id,
          type,
          text: type === 'text' ? text.trim() : '',
          problem: type === 'problem' || type === 'solution' ? problem : null,
          solution: type === 'solution' ? solution : null,
        });

        const populated = await message.populate('sender', 'name avatarUrl');

        io.to(roomName(groupId)).emit('message:new', populated.toClientJSON());
        return ack && ack({ ok: true, message: populated.toClientJSON() });
      } catch (err) {
        return ack && ack({ ok: false, error: 'Could not send message' });
      }
    });
  });
}

module.exports = initChatSocket;
