const jwt = require('jsonwebtoken');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, kind: 'session' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function signExtensionToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, kind: 'extension' },
    process.env.JWT_SECRET,
    { expiresIn: '90d' }
  );
}

function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

module.exports = { signToken, signExtensionToken, verifyToken };
