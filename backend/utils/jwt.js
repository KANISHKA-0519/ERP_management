const jwt = require('jsonwebtoken');

/**
 * Create a signed JWT for the given user id and role.
 */
function signToken(userId, role) {
  return jwt.sign(
    { userId: userId.toString(), role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

module.exports = { signToken };
