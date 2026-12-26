const jwt = require('jsonwebtoken');
const env = require('../config/env');
const store = require('../services/store');

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await store.findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'User session is no longer valid.' });
    }

    req.user = store.sanitizeUser(user);
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}

async function socketAuthMiddleware(socket, next) {
  try {
    const rawToken =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');

    if (!rawToken) {
      return next(new Error('Unauthorized: missing token'));
    }

    const decoded = jwt.verify(rawToken, env.jwtSecret);
    const user = await store.findUserById(decoded.sub);
    if (!user) {
      return next(new Error('Unauthorized: user not found'));
    }

    socket.user = store.sanitizeUser(user);
    return next();
  } catch (err) {
    return next(new Error('Unauthorized: invalid token'));
  }
}

module.exports = {
  signToken,
  requireAuth,
  requireAdmin,
  socketAuthMiddleware,
};
