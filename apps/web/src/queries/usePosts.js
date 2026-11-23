import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../hooks/useAuth";
import { keys } from "../lib/queryKeys";
import { findCachedPost } from "../cache/patchPost";
import { POSTS_ENDPOINT, POST_DETAILS_ENDPOINT, USER_POSTS_ENDPOINT } from "../consts";

export const FEED_PAGE_SIZE = 10;

/** Cursor for the page after this one: where the last post of the page sits in time. */
const cursorOf = (post) => `${post.createdAt}_${post._id}`;

/**
 * The feed, newest first, loaded a page at a time with a keyset cursor so a post
 * published mid-scroll never causes a repeat or a gap. Cached pages show
 * instantly when coming back to the feed and are refreshed quietly.
 */
export const useFeed = () => {
  const { auth } = useAuth();
  return useInfiniteQuery({
    queryKey: keys.feed(auth?.user?._id),
    initialPageParam: null,
    queryFn: async ({ pageParam }) => {
      const params = { limit: FEED_PAGE_SIZE };
      if (pageParam) params.before = pageParam;
      return (await api.get(POSTS_ENDPOINT, { params })).data;
    },
    getNextPageParam: (lastPage) => (lastPage.length < FEED_PAGE_SIZE ? undefined : cursorOf(lastPage[lastPage.length - 1])),
    // Re-fetching many pages one after another would move the feed under the reader
    refetchOnMount: (query) => query.state.data?.pages.length <= 1,
  });
};

/**
 * One post with all its comments. If the post is already in the feed it is
 * shown straight away (without comments) while the full post loads, so opening
 * a post feels instant.
 */
export const usePostQuery = (postId) => {
  const { auth } = useAuth();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: keys.post(auth?.user?._id, postId),
    queryFn: async () => (await api.get(POST_DETAILS_ENDPOINT(postId))).data,
    placeholderData: () => findCachedPost(queryClient, postId),
    retry: (count, error) => error?.response?.status !== 404 && count < 2,
  });
};

/** A user's profile and all of their posts (for the profile grid and "more from this author"). */
export const useUserPosts = (userId) => {
  const { auth } = useAuth();
  return useQuery({
    queryKey: keys.profilePosts(auth?.user?._id, userId),
    queryFn: async () => (await api.get(USER_POSTS_ENDPOINT(userId))).data,
    enabled: Boolean(userId),
    retry: (count, error) => error?.response?.status !== 404 && count < 2,
  });
};
