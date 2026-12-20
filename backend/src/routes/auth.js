const express = require('express');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const signToken = require('../utils/token');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Basic brute-force protection on credential endpoints.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false });

/** POST /api/auth/signup  { username, email, password, name? } */
router.post(
  '/signup',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { username, email, password, name } = req.body || {};
    if (!username || !email || !password) {
      throw new ApiError(400, 'Username, email and password are required');
    }
    const exists = await User.findOne({
      $or: [{ email: String(email).toLowerCase().trim() }, { username: String(username).trim() }],
    }).collation({ locale: 'en', strength: 2 });
    if (exists) {
      const field = exists.email === String(email).toLowerCase().trim() ? 'email' : 'username';
      throw new ApiError(409, `That ${field} is already taken`);
    }

    const user = await User.create({ username, email, password, name });
    res.status(201).json({ token: signToken(user), user: user.toPublic() });
  })
);

/** POST /api/auth/login  { email, password }  (email field also accepts a username) */
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) throw new ApiError(400, 'Email and password are required');

    const id = String(email).trim();
    const user = await User.findOne(id.includes('@') ? { email: id.toLowerCase() } : { username: id })
      .collation({ locale: 'en', strength: 2 })
      .select('+password');

    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, 'Invalid email or password');
    }
    res.json({ token: signToken(user), user: user.toPublic() });
  })
);

/** GET /api/auth/me  -> current user (validates a stored token) */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new ApiError(401, 'Account no longer exists');
    res.json({ user: user.toPublic() });
  })
);

module.exports = router;
