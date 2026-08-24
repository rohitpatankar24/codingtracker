const { signToken, signExtensionToken } = require('../utils/jwt');

function googleCallback(req, res) {
  const token = signToken(req.user);
  const redirectUrl = new URL('/auth/success', process.env.FRONTEND_URL);
  redirectUrl.searchParams.set('token', token);
  res.redirect(redirectUrl.toString());
}

function getMe(req, res) {
  res.json({ user: req.user.toPublicJSON() });
}

function getExtensionToken(req, res) {
  const token = signExtensionToken(req.user);
  res.json({ token });
}

module.exports = { googleCallback, getMe, getExtensionToken };
