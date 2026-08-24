const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  createChallenge,
  getChallenge,
  startChallenge,
  markSolvedManually,
  submitCode,
  closeChallenge,
} = require('../controllers/challenge.controller');

// Mounted twice in app.js under two different base paths:
//   /api/groups/:groupId/challenges         (create — needs the group context)
//   /api/challenges/:challengeId/...        (everything else — a challenge
//                                             is self-contained once it exists)
const groupScopedRouter = express.Router({ mergeParams: true });
groupScopedRouter.use(requireAuth);
groupScopedRouter.post('/:groupId/challenges', createChallenge);

const challengeScopedRouter = express.Router();
challengeScopedRouter.use(requireAuth);
challengeScopedRouter.get('/:challengeId', getChallenge);
challengeScopedRouter.post('/:challengeId/start', startChallenge);
challengeScopedRouter.post('/:challengeId/mark-solved-manual', markSolvedManually);
challengeScopedRouter.post('/:challengeId/submit-code', submitCode);
challengeScopedRouter.post('/:challengeId/close', closeChallenge);

module.exports = { groupScopedRouter, challengeScopedRouter };
