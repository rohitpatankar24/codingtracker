const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { getMessages, createMessage } = require('../controllers/message.controller');

const router = express.Router({ mergeParams: true });

router.get('/:groupId/messages', requireAuth, getMessages);
router.post('/:groupId/messages', requireAuth, createMessage);

module.exports = router;
