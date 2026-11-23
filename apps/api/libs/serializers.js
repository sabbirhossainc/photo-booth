const User = require("../models/User");
const Comment = require("../models/Comment");

/** How many recent likers a post carries for the avatar stack. */
const LIKES_PREVIEW = 3;

/**
 * User fields safe to show to anyone. Never includes the password hash,
 * email address or media-store internals.
 * @param {Object} user - Stored user
 * @returns {Object} Public user
 */
const publicUser = (user) => {
  if (!user) return { name: "Unknown", avatar: null };
  const { password, email, avatarPublicId, isDemo, ...rest } = user;
  return rest;
};

/**
 * The signed-in user's own view of their account (adds the email).
 * @param {Object} user - Stored user
 * @returns {Object} User without secrets
 */
const selfUser = (user) => {
  const { password, avatarPublicId, isDemo, ...rest } = user;
  return rest;
};

/**
 * Present a user for a viewer: the owner sees their email, everyone else does not.
 * @param {Object} user - Stored user
 * @param {String|null} viewerId - Requesting user's id, or null when anonymous
 * @returns {Object} User for the response
 */
const userFor = (user, viewerId) => (viewerId && user && user._id === viewerId ? selfUser(user) : publicUser(user));

/**
 * Shape posts for the API with a fixed number of database queries, however
 * many posts there are.
 *
 * Each post gets its author, `likesCount`, `likedByMe`, up to three recent
 * likers in `likes`, and `commentsCount`. With `withComments` it also gets
 * every comment (with its author), for the single-post view.
 *
 * @param {Object[]} posts - Stored posts
 * @param {Object} options
 * @param {String|null} options.viewerId - Requesting user's id, or null when anonymous
 * @param {Boolean} options.withComments - Include full comments
 * @returns {Object[]} Posts for the response
 */
const shapePosts = async (posts, { viewerId = null, withComments = false } = {}) => {
  if (!posts.length) return [];

  const postIds = posts.map((post) => post._id);

  const commentsByPost = {};
  let counts = {};
  if (withComments) {
    const lists = await Promise.all(postIds.map((id) => Comment.getPostComments(id)));
    postIds.forEach((id, index) => {
      commentsByPost[id] = lists[index];
    });
  } else {
    counts = await Comment.countByPosts(postIds);
  }

  const wantedUserIds = new Set();
  for (const post of posts) {
    wantedUserIds.add(post.userId);
    (post.likes || []).slice(-LIKES_PREVIEW).forEach((id) => wantedUserIds.add(id));
    (commentsByPost[post._id] || []).forEach((comment) => wantedUserIds.add(comment.userId));
  }
  const users = await User.findByIds([...wantedUserIds]);
  const usersById = new Map(users.map((user) => [user._id, user]));
  const present = (id) => publicUser(usersById.get(id) || { _id: id });

  return posts.map((post) => {
    const likeIds = post.likes || [];
    const comments = commentsByPost[post._id];
    const shaped = {
      ...post,
      user: present(post.userId),
      likes: likeIds
        .slice(-LIKES_PREVIEW)
        .reverse()
        .filter((id) => usersById.has(id))
        .map(present),
      likesCount: likeIds.length,
      likedByMe: viewerId ? likeIds.includes(viewerId) : false,
      commentsCount: comments ? comments.length : counts[post._id] || 0,
    };
    if (withComments) {
      shaped.comments = comments.map((comment) => ({ ...comment, user: present(comment.userId) }));
    }
    return shaped;
  });
};

module.exports = { LIKES_PREVIEW, publicUser, selfUser, userFor, shapePosts };
