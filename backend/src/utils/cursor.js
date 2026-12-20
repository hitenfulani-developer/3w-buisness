/**
 * Opaque cursor helpers for keyset ("seek") pagination.
 *
 * Instead of skip/offset (which gets slower the deeper you page and can show
 * duplicates when new posts arrive), each page remembers the sort value and
 * _id of its last item. The next page asks for items strictly "after" that
 * pair, which is served directly from a compound index.
 */
const mongoose = require('mongoose');

const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

const decode = (str) => {
  if (!str) return null;
  try {
    const { v, id } = JSON.parse(Buffer.from(str, 'base64url').toString('utf8'));
    if (!mongoose.isValidObjectId(id)) return null;
    return { v, id: new mongoose.Types.ObjectId(id) };
  } catch {
    return null;
  }
};

/**
 * Build the $match that returns documents after `cursor` for a
 * descending sort on (field, _id).
 */
const afterCursor = (field, cursor) => {
  if (!cursor) return {};
  const value = field === 'createdAt' ? new Date(cursor.v) : cursor.v;
  return {
    $or: [{ [field]: { $lt: value } }, { [field]: value, _id: { $lt: cursor.id } }],
  };
};

module.exports = { encode, decode, afterCursor };
