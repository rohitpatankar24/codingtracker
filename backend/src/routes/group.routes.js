const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  createGroup, listMyGroups, getGroup, requestToJoin, listJoinRequests,
  decideJoinRequest, leaveGroup, getLeaderboard, markAsRead,
} = require('../controllers/group.controller');

const router = express.Router();
router.use(requireAuth);

router.post('/', createGroup);
router.get('/', listMyGroups);
router.post('/join', requestToJoin);
router.get('/:groupId', getGroup);
router.get('/:groupId/requests', listJoinRequests);
router.post('/:groupId/requests/:userId', decideJoinRequest);
router.post('/:groupId/leave', leaveGroup);
router.get('/:groupId/leaderboard', getLeaderboard);
router.post('/:groupId/read', markAsRead);

module.exports = router;
