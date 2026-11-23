const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Notification = require("../models/Notification");
const User = require("../models/User");
const media = require("../config/media");
const { shapePosts, publicUser, userFor } = require("../libs/serializers");
const { decodeCursor } = require("../libs/cursor");

const MAX_PAGE_SIZE = 50;
const MAX_COMMENT_LENGTH = 1000;
const MAX_IMAGE_SIDE = 20000;

/** Id of the requesting user, or null for anonymous requests. */
const viewerOf = (req) => (req.user ? req.user._id : null);

/** Valid image dimension, or undefined when absent or out of range. */
const dimension = (value) => (Number.isInteger(value) && value > 0 && value <= MAX_IMAGE_SIDE ? value : undefined);

/** Trimmed comment text, or null when it is missing, blank or too long. */
const cleanComment = (text) => {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_COMMENT_LENGTH) return null;
  return trimmed;
};

/**
 * Create a new post
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const createPost = async (req, res) => {
  try {
    const { caption, image, imagePublicId, width, height } = req.body || {};

    // The image must already be uploaded to this app's Cloudinary folder
    if (!media.isOwnImage(image, imagePublicId, "post")) {
      return res.status(400).json({ message: "A valid uploaded image is required" });
    }

    // Create post
    const post = await Post.create({
      userId: req.user._id,
      caption: typeof caption === "string" ? caption : "",
      image,
      imagePublicId,
      width: dimension(width),
      height: dimension(height),
    });

    const [shaped] = await shapePosts([post], { viewerId: req.user._id });
    res.status(201).json(shaped);
  } catch (error) {
    console.error("Create post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Get posts, newest first. Use `before` (the cursor of the last post you
 * have) to load the next page; `page` is still accepted for older clients.
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const getPosts = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), MAX_PAGE_SIZE);

    let posts;
    if (req.query.before !== undefined) {
      const before = decodeCursor(req.query.before);
      if (!before) {
        return res.status(400).json({ message: "Invalid cursor", code: "BAD_REQUEST" });
      }
      posts = await Post.findPage({ limit, before });
    } else if (parseInt(req.query.page) > 1) {
      posts = await Post.findAll(parseInt(req.query.page), limit);
    } else {
      posts = await Post.findPage({ limit });
    }

    res.json(await shapePosts(posts, { viewerId: viewerOf(req) }));
  } catch (error) {
    console.error("Get posts error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Get a post by ID, with all of its comments
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const getPostById = async (req, res) => {
  try {
    const { id } = req.params;

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const [shaped] = await shapePosts([post], { viewerId: viewerOf(req), withComments: true });
    res.json(shaped);
  } catch (error) {
    console.error("Get post by ID error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Update a post
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    const { caption } = req.body || {};

    // Find post
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Check if user is the post owner
    if (post.userId !== req.user._id) {
      return res.status(403).json({ message: "Not authorized to update this post" });
    }

    // Only the caption can be edited
    const updateObj = {};
    if (typeof caption === "string") updateObj.caption = caption;

    // Update post
    await Post.update(id, req.user._id, updateObj);

    // Get updated post
    const updatedPost = await Post.findById(id);
    const [shaped] = await shapePosts([updatedPost], { viewerId: req.user._id });

    res.json(shaped);
  } catch (error) {
    console.error("Update post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Delete a post
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const deletePost = async (req, res) => {
  try {
    const { id } = req.params;

    // Find post
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Check if user is the post owner
    if (post.userId !== req.user._id) {
      return res.status(403).json({ message: "Not authorized to delete this post" });
    }

    // Delete related records first, then the post. If this is interrupted,
    // the leftovers point at a post that still exists, so nothing breaks and
    // deleting again is safe.
    await Comment.deleteByPost(id);
    await Notification.deleteByPost(id);
    await Post.delete(id, req.user._id);

    // Remove the image from Cloudinary (best effort; never fails the request)
    await media.removeImage(post.imagePublicId);

    res.json({ message: "Post deleted" });
  } catch (error) {
    console.error("Delete post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Put a like into an explicit state and answer with the new state.
 * Notifies the author only when a like is newly added.
 */
const applyLike = async (req, res, desired) => {
  const { id } = req.params;

  const post = await Post.findById(id);
  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  const { changed } = await Post.setLike(id, req.user._id, desired);

  if (changed && desired && post.userId !== req.user._id) {
    await Notification.create({
      type: "like",
      userId: post.userId,
      fromUserId: req.user._id,
      postId: id,
    });
  }

  const fresh = await Post.findById(id);
  return res.json({
    message: desired ? "Post liked" : "Post unliked",
    liked: desired,
    likesCount: (fresh.likes || []).length,
  });
};

/**
 * Toggle like on a post (kept for older clients; prefer PUT/DELETE)
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    const alreadyLiked = (post.likes || []).includes(req.user._id);
    return await applyLike(req, res, !alreadyLiked);
  } catch (error) {
    console.error("Toggle like error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Like a post. Idempotent.
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const likePost = async (req, res) => {
  try {
    return await applyLike(req, res, true);
  } catch (error) {
    console.error("Like post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Remove a like from a post. Idempotent.
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const unlikePost = async (req, res) => {
  try {
    return await applyLike(req, res, false);
  } catch (error) {
    console.error("Unlike post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Add a comment to a post
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const text = cleanComment((req.body || {}).text);

    // Validate input
    if (!text) {
      return res.status(400).json({ message: "Comment text is required (up to 1000 characters)" });
    }

    // Find post
    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    // Create comment
    const comment = await Comment.create({
      postId: id,
      userId: req.user._id,
      text,
    });

    // Create notification if post owner is not the commenter
    if (post.userId !== req.user._id) {
      await Notification.create({
        type: "comment",
        userId: post.userId,
        fromUserId: req.user._id,
        postId: id,
      });
    }

    res.status(201).json({
      comment: {
        ...comment,
        user: publicUser(req.user),
      },
      message: "Comment added",
    });
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Update a comment
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const text = cleanComment((req.body || {}).text);

    // Validate input
    if (!text) {
      return res.status(400).json({ message: "Comment text is required (up to 1000 characters)" });
    }

    // Find comment
    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    // Check if user is the comment owner
    if (comment.userId !== req.user._id) {
      return res.status(403).json({ message: "Not authorized to update this comment" });
    }

    // Update comment
    await Comment.update(commentId, req.user._id, { text });

    // Get updated comment
    const updatedComment = await Comment.findById(commentId);

    res.json({
      comment: {
        ...updatedComment,
        user: publicUser(req.user),
      },
      message: "Comment updated successfully",
    });
  } catch (error) {
    console.error("Update comment error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Delete a comment
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    // Find comment
    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    // Check if user is the comment owner
    if (comment.userId !== req.user._id) {
      return res.status(403).json({ message: "Not authorized to delete this comment" });
    }

    // Delete comment
    await Comment.delete(commentId, req.user._id);

    res.json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Get user's posts
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const getUserPosts = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id; // Allow getting posts for specific user or current user

    // Get user information
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const posts = await Post.getUserPosts(userId);
    const shaped = await shapePosts(posts, { viewerId: viewerOf(req) });

    res.json({
      user: userFor(user, viewerOf(req)),
      posts: shaped,
      postsCount: shaped.length,
    });
  } catch (error) {
    console.error("Get user posts error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  toggleLike,
  likePost,
  unlikePost,
  addComment,
  updateComment,
  deleteComment,
  getUserPosts,
};
