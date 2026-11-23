const db = require("../config/database");

/**
 * Post model for handling post-related database operations
 */
class Post {
  /**
   * Create a new post
   * @param {Object} postData - Post data
   * @returns {Object} Created post
   */
  static async create(postData) {
    const post = {
      userId: postData.userId,
      caption: postData.caption,
      image: postData.image,
      imagePublicId: postData.imagePublicId,
      likes: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Optional image size, so clients can reserve space before the image loads
    if (Number.isInteger(postData.width) && Number.isInteger(postData.height)) {
      post.width = postData.width;
      post.height = postData.height;
    }

    return await db.posts.insert(post);
  }

  /**
   * Find all posts with pagination
   * @param {Number} page - Page number
   * @param {Number} limit - Number of posts per page
   * @returns {Array} Posts
   */
  static async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const posts = await db.posts.findWithSort({}, { createdAt: -1 }, skip, limit);

    return posts;
  }

  /**
   * Find one page of posts with keyset pagination: newest first, strictly
   * older than the cursor. Stable while new posts are published.
   * @param {Object} options
   * @param {Number} options.limit - Page size
   * @param {{createdAt: Date, id: String}|null} options.before - Cursor (last post of the previous page)
   * @returns {Array} Posts
   */
  static async findPage({ limit = 10, before = null } = {}) {
    const query = before
      ? {
          $or: [
            { createdAt: { $lt: before.createdAt } },
            { createdAt: before.createdAt, _id: { $lt: before.id } },
          ],
        }
      : {};
    return await db.posts.find(query, { sort: { createdAt: -1, _id: -1 }, limit });
  }

  /**
   * Find a post by ID
   * @param {String} id - Post ID
   * @returns {Object} Found post
   */
  static async findById(id) {
    return await db.posts.findOne({ _id: id });
  }

  /**
   * Update a post
   * @param {String} id - Post ID
   * @param {String} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Number} Number of updated records
   */
  static async update(id, userId, updateData) {
    return await db.posts.update({ _id: id, userId }, { $set: { ...updateData, updatedAt: new Date() } });
  }

  /**
   * Delete a post
   * @param {String} id - Post ID
   * @param {String} userId - User ID
   * @returns {Number} Number of deleted records
   */
  static async delete(id, userId) {
    return await db.posts.remove({ _id: id, userId });
  }

  /**
   * Toggle like on a post
   * @param {String} id - Post ID
   * @param {String} userId - User ID
   * @returns {Object} Updated post
   */
  static async toggleLike(id, userId) {
    const post = await db.posts.findOne({ _id: id });

    if (!post) {
      throw new Error("Post not found");
    }

    // Check if user already liked the post
    const alreadyLiked = post.likes.includes(userId);

    if (alreadyLiked) {
      // Remove like
      await db.posts.update({ _id: id }, { $pull: { likes: userId }, $set: { updatedAt: new Date() } });
      return { liked: false };
    } else {
      // Add like
      // $addToSet keeps a double-click from liking twice
      await db.posts.update({ _id: id }, { $addToSet: { likes: userId }, $set: { updatedAt: new Date() } });
      return { liked: true };
    }
  }

  /**
   * Set a like to an explicit state. Idempotent: repeating it changes nothing.
   * @param {String} id - Post ID
   * @param {String} userId - User ID
   * @param {Boolean} liked - Desired state
   * @returns {Object} { changed } whether the stored state actually changed
   */
  static async setLike(id, userId, liked) {
    const post = await db.posts.findOne({ _id: id });
    if (!post) {
      throw new Error("Post not found");
    }
    const alreadyLiked = (post.likes || []).includes(userId);
    if (alreadyLiked === liked) {
      return { changed: false };
    }
    const update = liked ? { $addToSet: { likes: userId } } : { $pull: { likes: userId } };
    await db.posts.update({ _id: id }, update);
    return { changed: true };
  }

  /**
   * Get user's posts
   * @param {String} userId - User ID
   * @returns {Array} User's posts
   */
  static async getUserPosts(userId) {
    return await db.posts.find({ userId }, { sort: { createdAt: -1 } });
  }
}

module.exports = Post;
