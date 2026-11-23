// Query keys. Anything that depends on who is signed in carries the user id,
// so one account can never be shown another account's cached data
// (for example `likedByMe`). "anon" is the signed-out visitor.

const who = (userId) => userId ?? "anon";

export const keys = {
  feed: (userId) => ["feed", who(userId)],
  post: (userId, postId) => ["post", who(userId), postId],
  profile: (userId, profileId) => ["profile", who(userId), profileId],
  profilePosts: (userId, profileId) => ["profilePosts", who(userId), profileId],
  notifications: (userId) => ["notifications", who(userId)],
  unreadCount: (userId) => ["unreadCount", who(userId)],
};

// Roots, for patching a post wherever it is cached (see cache/patchPost.js)
export const POST_ROOTS = ["feed", "post", "profilePosts"];
