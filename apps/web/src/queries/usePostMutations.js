import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { getErrorMessage } from "../utils/getErrorMessage";
import { findCachedPost, findPostDetail, patchPost, removePost, restoreSnapshot, snapshotPosts } from "../cache/patchPost";
import {
  addComment,
  briefUser,
  insertComment,
  patchComment,
  removeComment,
  replaceComment,
  setCaption,
  setLiked,
} from "../cache/postUpdaters";
import {
  COMMENT_DELETE_ENDPOINT,
  POSTS_COMMENT_ENDPOINT,
  POSTS_LIKE_ENDPOINT,
  POST_DELETE_ENDPOINT,
  POST_DETAILS_ENDPOINT,
} from "../consts";

/*
 * Every mutation here follows the same shape:
 *   onMutate  - change what is on screen now, in every cached copy of the post
 *   onError   - undo exactly that change and say what failed
 * Nothing refetches the feed or shows a page-level loading state, so the page
 * never moves under the reader. Success needs no message: the result is
 * already visible.
 */

let tempCounter = 0;
const tempId = () => `temp-${Date.now()}-${++tempCounter}`;

/**
 * Like or unlike. Requests for one post run one after another and each says
 * which state it wants (PUT or DELETE), so pressing quickly or retrying can
 * never flip the result. Call `mutate({ liked })` with the state you want.
 */
export const useLikeMutation = (postId) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { auth } = useAuth();
  const me = auth?.user;

  return useMutation({
    mutationKey: ["like", postId],
    scope: { id: `like-${postId}` },
    mutationFn: ({ liked }) => api.request({ method: liked ? "put" : "delete", url: POSTS_LIKE_ENDPOINT(postId) }),
    onMutate: ({ liked }) => {
      patchPost(queryClient, postId, (post) => setLiked(post, liked, me));
    },
    onError: (error, { liked }) => {
      patchPost(queryClient, postId, (post) => setLiked(post, !liked, me));
      toast.error(getErrorMessage(error, "Couldn't update your like."), { key: `like-${postId}` });
    },
  });
};

/** Add a comment. It appears at once; if the server refuses it disappears and the text goes back to the caller. */
export const useAddComment = (postId) => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { auth } = useAuth();
  const me = auth?.user;

  return useMutation({
    mutationKey: ["comment", "add", postId],
    mutationFn: async (text) => (await api.post(POSTS_COMMENT_ENDPOINT(postId), { text })).data.comment,
    onMutate: (text) => {
      const id = tempId();
      const now = new Date().toISOString();
      const optimistic = { _id: id, postId, userId: me._id, text, createdAt: now, user: briefUser(me), pending: true };
      patchPost(queryClient, postId, (post) => addComment(post, optimistic));
      return { id };
    },
    onSuccess: (comment, _text, context) => {
      patchPost(queryClient, postId, (post) => replaceComment(post, context.id, comment));
    },
    onError: (error, _text, context) => {
      patchPost(queryClient, postId, (post) => removeComment(post, context.id));
      toast.error(getErrorMessage(error, "Couldn't post your comment."));
    },
  });
};

/** Edit your own comment in place. Call `mutate({ commentId, text })`. */
export const useEditComment = (postId) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationKey: ["comment", "edit", postId],
    mutationFn: async ({ commentId, text }) =>
      (await api.patch(COMMENT_DELETE_ENDPOINT(commentId), { text })).data.comment,
    onMutate: ({ commentId, text }) => {
      const previous = findPostDetail(queryClient, postId)?.comments?.find((comment) => comment._id === commentId);
      patchPost(queryClient, postId, (post) => patchComment(post, commentId, { text, updatedAt: new Date().toISOString() }));
      return { previous };
    },
    onSuccess: (comment, { commentId }) => {
      patchPost(queryClient, postId, (post) => patchComment(post, commentId, { text: comment.text, updatedAt: comment.updatedAt }));
    },
    onError: (error, { commentId }, context) => {
      if (context?.previous) {
        const { text, updatedAt } = context.previous;
        patchPost(queryClient, postId, (post) => patchComment(post, commentId, { text, updatedAt }));
      }
      toast.error(getErrorMessage(error, "Couldn't save your edit."));
    },
  });
};

/** Delete your own comment. It leaves at once and comes back, in place, if the server refuses. */
export const useDeleteComment = (postId) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationKey: ["comment", "delete", postId],
    mutationFn: (commentId) => api.delete(COMMENT_DELETE_ENDPOINT(commentId)),
    onMutate: (commentId) => {
      const detail = findPostDetail(queryClient, postId);
      const index = detail?.comments?.findIndex((comment) => comment._id === commentId) ?? -1;
      const removed = index >= 0 ? detail.comments[index] : null;
      patchPost(queryClient, postId, (post) => removeComment(post, commentId));
      return { removed, index };
    },
    onError: (error, _commentId, context) => {
      if (context?.removed) {
        patchPost(queryClient, postId, (post) => insertComment(post, context.removed, context.index));
      }
      toast.error(getErrorMessage(error, "Couldn't delete the comment."));
    },
  });
};

/** Edit your post's caption. */
export const useEditCaption = (postId) => {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationKey: ["post", "caption", postId],
    mutationFn: async (caption) => (await api.patch(POST_DETAILS_ENDPOINT(postId), { caption })).data,
    onMutate: (caption) => {
      const previous = findCachedPost(queryClient, postId)?.caption;
      patchPost(queryClient, postId, (post) => setCaption(post, caption));
      return { previous };
    },
    onError: (error, _caption, context) => {
      if (context && context.previous !== undefined) {
        patchPost(queryClient, postId, (post) => setCaption(post, context.previous));
      }
      toast.error(getErrorMessage(error, "Couldn't save the caption."));
    },
  });
};

/** Delete your post. It leaves the feed, profile and post page at once, and returns everywhere if the server refuses. */
export const useDeletePost = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationKey: ["post", "delete"],
    mutationFn: (postId) => api.delete(POST_DELETE_ENDPOINT(postId)),
    onMutate: (postId) => {
      const snapshot = snapshotPosts(queryClient);
      removePost(queryClient, postId);
      return { snapshot };
    },
    onError: (error, _postId, context) => {
      if (context?.snapshot) restoreSnapshot(queryClient, context.snapshot);
      toast.error(getErrorMessage(error, "Couldn't delete the post."));
    },
  });
};
