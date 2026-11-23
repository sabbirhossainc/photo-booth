/**
 * Feed cursor: "<createdAt ISO>_<post id>" taken from the last post of the
 * previous page. Posts are ordered by createdAt then id, so this pair is a
 * stable position even when new posts are published meanwhile.
 */

const CURSOR_PATTERN = /^(\d{4}-\d{2}-\d{2}T[\d:.]+Z)_([a-f0-9]{24})$/;

/**
 * @param {Object} post - Post with createdAt and _id
 * @returns {String} Cursor pointing just after this post
 */
const encodeCursor = (post) => `${new Date(post.createdAt).toISOString()}_${post._id}`;

/**
 * @param {String} value - Cursor from the query string
 * @returns {{createdAt: Date, id: String}|null} Parsed cursor, or null if invalid
 */
const decodeCursor = (value) => {
  if (typeof value !== "string") return null;
  const match = CURSOR_PATTERN.exec(value);
  if (!match) return null;
  const createdAt = new Date(match[1]);
  if (Number.isNaN(createdAt.getTime())) return null;
  return { createdAt, id: match[2] };
};

module.exports = { encodeCursor, decodeCursor };
