const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { listContests } = require('../controllers/contest.controller');

const router = express.Router();
router.get('/', requireAuth, listContests);

module.exports = router;
