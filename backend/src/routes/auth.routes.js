const express = require('express');
const passport = require('../config/passport');
const { requireAuth } = require('../middleware/auth');
const { googleCallback, getMe, getExtensionToken } = require('../controllers/auth.controller');

const router = express.Router();

router.get('/google', passport.authenticate('google', { session: false, scope: ['profile', 'email'] }));
router.get('/google/callback', passport.authenticate('google', { session: false, failureRedirect: '/login-failed' }), googleCallback);
router.get('/me', requireAuth, getMe);
router.get('/extension-token', requireAuth, getExtensionToken);

module.exports = router;
