// Pure functions that return an updated copy of a post. The optimistic
// mutations hand them to patchPost() so every cached copy changes the same way,
// and use their inverses to undo a change when the server says no.

const PREVIEW = 3; // the API sends at most three recent likers for the avatar stack

/** The few user fields shown next to a like or a comment. */
export const briefUser = (user) => ({ _id: user._id, name: user.name, avatar: user.avatar ?? null });

/** Set the liked state for `me`. Does nothing if the post is already in that state. */
export const setLiked = (post, liked, me) => {
  if (Boolean(post.likedByMe) === liked) return post;

  const others = (post.likes ?? []).filter((user) => user._id !== me._id);
  return {
    ...post,
    likedByMe: liked,
    likesCount: Math.max(0, (post.likesCount ?? 0) + (liked ? 1 : -1)),
    likes: liked ? [briefUser(me), ...others].slice(0, PREVIEW) : others,
  };
};

/** Append a comment. The list is only touched if this copy of the post has loaded comments. */
export const addComment = (post, comment) => ({
  ...post,
  comments: post.comments ? [...post.comments, comment] : post.comments,
  commentsCount: (post.commentsCount ?? 0) + 1,
});

/** Swap a temporary (optimistic) comment for the one the server created. */
export const replaceComment = (post, commentId, comment) => ({
  ...post,
  comments: post.comments?.map((existing) => (existing._id === commentId ? comment : existing)),
});

/** Remove a comment and lower the count. */
export const removeComment = (post, commentId) => {
  if (!post.comments) {
    return { ...post, commentsCount: Math.max(0, (post.commentsCount ?? 0) - 1) };
  }
  if (!post.comments.some((comment) => comment._id === commentId)) return post;
  return {
    ...post,
    comments: post.comments.filter((comment) => comment._id !== commentId),
    commentsCount: Math.max(0, (post.commentsCount ?? 0) - 1),
  };
};

/** Put a removed comment back at its old position (undo of removeComment). */
export const insertComment = (post, comment, index) => {
  if (!post.comments) return { ...post, commentsCount: (post.commentsCount ?? 0) + 1 };
  if (post.comments.some((existing) => existing._id === comment._id)) return post;
  const comments = [...post.comments];
  comments.splice(Math.min(index, comments.length), 0, comment);
  return { ...post, comments, commentsCount: (post.commentsCount ?? 0) + 1 };
};

/** Change a comment's fields in place (text, updatedAt). */
export const patchComment = (post, commentId, fields) => ({
  ...post,
  comments: post.comments?.map((comment) => (comment._id === commentId ? { ...comment, ...fields } : comment)),
});

export const setCaption = (post, caption) => ({ ...post, caption });

/** A comment that was edited has an updatedAt later than its createdAt. */
export const isEdited = (comment) =>
  Boolean(comment.updatedAt) && new Date(comment.updatedAt).getTime() > new Date(comment.createdAt).getTime();
