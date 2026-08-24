const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { connectPlatform, resyncPlatform, disconnectPlatform } = require('../controllers/platform.controller');

const router = express.Router();
router.use(requireAuth);

router.put('/me/platforms/:platform', connectPlatform);
router.post('/me/platforms/:platform/sync', resyncPlatform);
router.delete('/me/platforms/:platform', disconnectPlatform);

module.exports = router;
