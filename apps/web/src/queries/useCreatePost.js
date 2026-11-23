import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { keys } from "../lib/queryKeys";
import { uploadImage } from "../utils/uploadImage";
import { POSTS_ENDPOINT } from "../consts";

/** Put a new post at the top of the first page of the cached feed (if the feed is cached). */
export const prependToFeed = (data, post) => {
  if (!data || !Array.isArray(data.pages) || data.pages.length === 0) return data;
  if (data.pages.some((page) => page.some((existing) => existing._id === post._id))) return data;
  return { ...data, pages: [[post, ...data.pages[0]], ...data.pages.slice(1)] };
};

/**
 * Publish a post: upload the picture straight to the media store, then create
 * the post with its URL. This one is not optimistic (it has to upload), so the
 * composer shows a busy button while it works. On success the post appears at
 * the top of the feed and on the author's profile without any reload.
 *
 * Call `mutate({ file, caption })`. Errors are returned to the caller (the
 * composer shows them inline), so no toast is raised here.
 */
export const useCreatePost = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { auth } = useAuth();
  const userId = auth?.user?._id;

  return useMutation({
    mutationKey: ["post", "create"],
    mutationFn: async ({ file, caption }) => {
      const { url, publicId, width, height } = await uploadImage(api, file, "post");
      const { data } = await api.post(POSTS_ENDPOINT, { caption: caption.trim(), image: url, imagePublicId: publicId, width, height });
      return data;
    },
    onSuccess: (post) => {
      queryClient.setQueryData(keys.feed(userId), (data) => prependToFeed(data, post));
      queryClient.setQueryData(keys.profilePosts(userId, userId), (data) =>
        data ? { ...data, posts: [post, ...data.posts], postsCount: data.postsCount + 1 } : data
      );
      toast.success("Posted");
    },
  });
};
