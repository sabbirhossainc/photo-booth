/**
 * After the signed-in user changes their name or photo, show the change on
 * every cached post and reply they wrote, so the feed does not keep the old
 * name or picture until it is reloaded.
 */
const brief = (user) => ({ _id: user._id, name: user.name, avatar: user.avatar ?? null });

const withUser = (post, user) => {
  if (!post) return post;
  const next = post.user?._id === user._id ? { ...post, user: { ...post.user, ...brief(user) } } : post;
  if (!next.comments?.some((comment) => comment.userId === user._id)) return next;
  return {
    ...next,
    comments: next.comments.map((comment) =>
      comment.userId === user._id ? { ...comment, user: { ...comment.user, ...brief(user) } } : comment
    ),
  };
};

export const patchUserEverywhere = (queryClient, user) => {
  queryClient.setQueriesData({ queryKey: ["feed"] }, (data) =>
    data?.pages ? { ...data, pages: data.pages.map((page) => page.map((post) => withUser(post, user))) } : data
  );
  queryClient.setQueriesData({ queryKey: ["post"] }, (post) => withUser(post, user));
  queryClient.setQueriesData({ queryKey: ["profilePosts"] }, (data) => {
    if (!data?.posts) return data;
    const owner = data.user?._id === user._id ? { ...data.user, ...user } : data.user;
    return { ...data, user: owner, posts: data.posts.map((post) => withUser(post, user)) };
  });
};
