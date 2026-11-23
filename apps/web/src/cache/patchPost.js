import { POST_ROOTS } from "../lib/queryKeys";

/**
 * A post can be cached in several places at once: the feed (many pages), the
 * post page, and a profile's grid. These helpers change it in all of them, so
 * liking in the feed is instantly visible on the post page and the profile.
 *
 * They match by query-key ROOT, so they cover whichever user's cache exists.
 */

const mapFeed = (data, fn) =>
  data && Array.isArray(data.pages) ? { ...data, pages: data.pages.map((page) => page.map(fn).filter(Boolean)) } : data;

const mapProfilePosts = (data, fn) => {
  if (!data || !Array.isArray(data.posts)) return data;
  const posts = data.posts.map(fn).filter(Boolean);
  return { ...data, posts, postsCount: posts.length };
};

/**
 * Apply `updater(post)` to the post with this id everywhere it is cached.
 * An updater returning `null` removes the post from lists.
 */
export const patchPost = (queryClient, postId, updater) => {
  const apply = (post) => (post && post._id === postId ? updater(post) : post);

  queryClient.setQueriesData({ queryKey: ["feed"] }, (data) => mapFeed(data, apply));
  queryClient.setQueriesData({ queryKey: ["profilePosts"] }, (data) => mapProfilePosts(data, apply));
  queryClient.setQueriesData({ queryKey: ["post"] }, (post) => {
    if (!post || post._id !== postId) return post;
    return updater(post) ?? post;
  });
};

/** Remove a post from the feed and profile grids, and drop its page from the cache. */
export const removePost = (queryClient, postId) => {
  patchPost(queryClient, postId, () => null);
  queryClient.removeQueries({
    queryKey: ["post"],
    predicate: (query) => query.queryKey[2] === postId,
  });
};

/**
 * Copy of every cached query that can hold a post, for undoing a change that
 * touched many places (deleting a post).
 */
export const snapshotPosts = (queryClient) =>
  POST_ROOTS.flatMap((root) => queryClient.getQueriesData({ queryKey: [root] }));

export const restoreSnapshot = (queryClient, snapshot) => {
  for (const [key, data] of snapshot) {
    queryClient.setQueryData(key, data);
  }
};

/** The post with this id from any cache, or undefined. Useful to seed a page instantly. */
export const findCachedPost = (queryClient, postId) => {
  for (const [, data] of queryClient.getQueriesData({ queryKey: ["feed"] })) {
    for (const page of data?.pages ?? []) {
      const hit = page.find((post) => post._id === postId);
      if (hit) return hit;
    }
  }
  for (const [, data] of queryClient.getQueriesData({ queryKey: ["profilePosts"] })) {
    const hit = data?.posts?.find((post) => post._id === postId);
    if (hit) return hit;
  }
  return undefined;
};

/** The full post (with comments) from the post-page cache, or undefined. */
export const findPostDetail = (queryClient, postId) =>
  queryClient
    .getQueriesData({ queryKey: ["post"] })
    .map(([, post]) => post)
    .find((post) => post?._id === postId);
