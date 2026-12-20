const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

/** Issue a signed JWT for a user document. */
module.exports = (user) =>
  jwt.sign({ id: user._id.toString(), username: user.username }, jwtSecret, {
    expiresIn: jwtExpiresIn,
  });
