const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/**
 * Keeps the uploaded image in memory; it is saved into MongoDB with the post.
 * The frontend already compresses images before upload, so 5 MB is generous.
 */
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    return cb(new ApiError(400, 'Only JPG, PNG, WEBP or GIF images are allowed'));
  },
});
