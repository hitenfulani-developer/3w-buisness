const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const ApiError = require('../utils/ApiError');

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

/** Rejects the request unless a valid JWT is supplied. Sets req.user. */
const requireAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next(new ApiError(401, 'Please log in to continue'));
  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = { id: payload.id, username: payload.username };
    return next();
  } catch {
    return next(new ApiError(401, 'Session expired, please log in again'));
  }
};

/** Like requireAuth, but lets anonymous requests through (req.user = null). */
const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  req.user = null;
  if (token) {
    try {
      const payload = jwt.verify(token, jwtSecret);
      req.user = { id: payload.id, username: payload.username };
    } catch {
      /* ignore invalid token for public routes */
    }
  }
  next();
};

module.exports = { requireAuth, optionalAuth };
