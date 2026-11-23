import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthContext } from "../contexts";
import { ToastContext } from "../components/toast/ToastContext";
import { keys } from "../lib/queryKeys";
import {
  useAddComment,
  useDeleteComment,
  useDeletePost,
  useEditCaption,
  useEditComment,
  useLikeMutation,
} from "./usePostMutations";

const mocks = vi.hoisted(() => ({ request: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("../api", () => ({ api: mocks, session: {} }));

const ME = { _id: "me", name: "Me", avatar: null, email: "me@example.com" };
const AUTHOR = { _id: "au", name: "Author", avatar: null };

const feedPost = (extra = {}) => ({
  _id: "p1", user: AUTHOR, caption: "hello", likedByMe: false, likesCount: 0, likes: [], commentsCount: 0, ...extra,
});

let qc;
let toast;
const wrapper = ({ children }) => (
  <QueryClientProvider client={qc}>
    <AuthContext.Provider value={{ auth: { accessToken: "t", user: ME }, setAuth: () => {} }}>
      <ToastContext.Provider value={toast}>{children}</ToastContext.Provider>
    </AuthContext.Provider>
  </QueryClientProvider>
);

/** The same post cached in the feed, on its own page and in the author's profile grid. */
const seed = (post = feedPost()) => {
  qc.setQueryData(keys.feed("me"), { pages: [[post, feedPost({ _id: "p2" })]], pageParams: [null] });
  qc.setQueryData(keys.post("me", post._id), { ...post, comments: [] });
  qc.setQueryData(keys.profilePosts("me", "au"), { user: AUTHOR, posts: [post], postsCount: 1 });
};
const inFeed = (id = "p1") => qc.getQueryData(keys.feed("me")).pages[0].find((p) => p._id === id);
const onPage = () => qc.getQueryData(keys.post("me", "p1"));
const inProfile = () => qc.getQueryData(keys.profilePosts("me", "au")).posts[0];

beforeEach(() => {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  Object.values(mocks).forEach((fn) => fn.mockReset());
  seed();
});

describe("useLikeMutation", () => {
  it("likes instantly everywhere, sending PUT", async () => {
    let finish;
    mocks.request.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useLikeMutation("p1"), { wrapper });

    act(() => result.current.mutate({ liked: true }));

    // before the server has answered
    await waitFor(() => expect(inFeed()).toMatchObject({ likedByMe: true, likesCount: 1 }));
    expect(onPage()).toMatchObject({ likedByMe: true, likesCount: 1 });
    expect(inProfile()).toMatchObject({ likedByMe: true, likesCount: 1 });
    expect(inFeed("p2").likedByMe).toBe(false);

    finish({ data: {} });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.request).toHaveBeenCalledWith({ method: "put", url: "/posts/p1/like" });
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("unlikes with DELETE and lowers the count", async () => {
    seed(feedPost({ likedByMe: true, likesCount: 3, likes: [{ _id: "me", name: "Me" }] }));
    mocks.request.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useLikeMutation("p1"), { wrapper });

    await act(() => result.current.mutateAsync({ liked: false }));

    expect(inFeed()).toMatchObject({ likedByMe: false, likesCount: 2 });
    expect(mocks.request).toHaveBeenCalledWith({ method: "delete", url: "/posts/p1/like" });
  });

  it("puts everything back and says what failed when the server refuses", async () => {
    mocks.request.mockRejectedValue({ response: { status: 500, data: {} } });
    const { result } = renderHook(() => useLikeMutation("p1"), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ liked: true }).catch(() => {});
    });

    expect(inFeed()).toMatchObject({ likedByMe: false, likesCount: 0 });
    expect(onPage()).toMatchObject({ likedByMe: false, likesCount: 0 });
    expect(inProfile()).toMatchObject({ likedByMe: false, likesCount: 0 });
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/server had a problem/i), expect.anything());
  });

  it("ends in the right state after rapid presses, with requests in order", async () => {
    const calls = [];
    mocks.request.mockImplementation(async (config) => {
      calls.push(config.method);
      return { data: {} };
    });
    const { result } = renderHook(() => useLikeMutation("p1"), { wrapper });

    // three quick presses: like, unlike, like. Each press asks for the opposite of what is on screen.
    await act(async () => {
      result.current.mutate({ liked: !inFeed().likedByMe });
      result.current.mutate({ liked: !inFeed().likedByMe });
      result.current.mutate({ liked: !inFeed().likedByMe });
    });

    await waitFor(() => expect(calls).toHaveLength(3));
    expect(calls).toEqual(["put", "delete", "put"]);
    expect(inFeed()).toMatchObject({ likedByMe: true, likesCount: 1 });
    expect(onPage()).toMatchObject({ likedByMe: true, likesCount: 1 });
  });
});

describe("useAddComment", () => {
  it("shows the comment at once and keeps counts right in the feed, post page and profile", async () => {
    let finish;
    mocks.post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useAddComment("p1"), { wrapper });

    act(() => result.current.mutate("Nice shot"));

    await waitFor(() => expect(onPage().comments).toHaveLength(1));
    expect(onPage().comments[0]).toMatchObject({ text: "Nice shot", pending: true, user: { name: "Me" } });
    expect(onPage().comments[0].user.email).toBeUndefined();
    expect(inFeed().commentsCount).toBe(1);
    expect(inProfile().commentsCount).toBe(1);
    expect(inFeed().comments).toBeUndefined();

    finish({ data: { comment: { _id: "real1", text: "Nice shot", user: { name: "Me" }, createdAt: "2026-01-01T00:00:00.000Z" } } });
    await waitFor(() => expect(onPage().comments[0]._id).toBe("real1"));
    expect(onPage().comments[0].pending).toBeUndefined();
    expect(inFeed().commentsCount).toBe(1);
  });

  it("removes the comment and restores the count when it fails, so the caller can restore the text", async () => {
    mocks.post.mockRejectedValue({ response: { status: 400, data: { message: "Comment text is required" } } });
    const { result } = renderHook(() => useAddComment("p1"), { wrapper });
    const onError = vi.fn();

    await act(async () => {
      result.current.mutate("   x", { onError });
    });

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onPage().comments).toHaveLength(0);
    expect(inFeed().commentsCount).toBe(0);
    expect(toast.error).toHaveBeenCalledWith("Comment text is required");
    expect(onError.mock.calls[0][1]).toBe("   x");
  });
});

describe("useEditComment and useDeleteComment", () => {
  const withComment = () => {
    const comment = { _id: "c1", text: "old", createdAt: "2026-01-01T00:00:00.000Z", userId: "me", user: { name: "Me" } };
    seed(feedPost({ commentsCount: 1 }));
    qc.setQueryData(keys.post("me", "p1"), { ...feedPost({ commentsCount: 1 }), comments: [comment] });
    return comment;
  };

  it("edits in place and marks it edited", async () => {
    withComment();
    mocks.patch.mockResolvedValue({ data: { comment: { _id: "c1", text: "new", updatedAt: "2026-01-02T00:00:00.000Z" } } });
    const { result } = renderHook(() => useEditComment("p1"), { wrapper });

    await act(() => result.current.mutateAsync({ commentId: "c1", text: "new" }));

    expect(onPage().comments[0]).toMatchObject({ text: "new", updatedAt: "2026-01-02T00:00:00.000Z" });
  });

  it("restores the old text if the edit fails", async () => {
    withComment();
    mocks.patch.mockRejectedValue({ response: { status: 403, data: { message: "Not authorized to update this comment" } } });
    const { result } = renderHook(() => useEditComment("p1"), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ commentId: "c1", text: "new" }).catch(() => {});
    });

    expect(onPage().comments[0].text).toBe("old");
    expect(toast.error).toHaveBeenCalledWith("Not authorized to update this comment");
  });

  it("deletes at once and lowers the count", async () => {
    withComment();
    mocks.delete.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useDeleteComment("p1"), { wrapper });

    await act(() => result.current.mutateAsync("c1"));

    expect(onPage().comments).toHaveLength(0);
    expect(onPage().commentsCount).toBe(0);
    expect(inFeed().commentsCount).toBe(0);
  });

  it("brings a comment back in the same place when the delete fails", async () => {
    const first = { _id: "c0", text: "first", createdAt: "2026-01-01T00:00:00.000Z" };
    const second = withComment();
    qc.setQueryData(keys.post("me", "p1"), { ...feedPost({ commentsCount: 2 }), comments: [first, second] });
    mocks.delete.mockRejectedValue({ response: { status: 500, data: {} } });
    const { result } = renderHook(() => useDeleteComment("p1"), { wrapper });

    await act(async () => {
      await result.current.mutateAsync("c1").catch(() => {});
    });

    expect(onPage().comments.map((c) => c._id)).toEqual(["c0", "c1"]);
    expect(onPage().commentsCount).toBe(2);
    expect(toast.error).toHaveBeenCalled();
  });
});

describe("useEditCaption", () => {
  it("changes the caption in the feed, the post page and the profile, and undoes it on failure", async () => {
    mocks.patch.mockRejectedValue({ response: { status: 500, data: {} } });
    const { result } = renderHook(() => useEditCaption("p1"), { wrapper });

    await act(async () => {
      result.current.mutate("new caption");
    });
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(inFeed().caption).toBe("hello");
    expect(onPage().caption).toBe("hello");
    expect(inProfile().caption).toBe("hello");
  });

  it("keeps the new caption everywhere when it succeeds", async () => {
    mocks.patch.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useEditCaption("p1"), { wrapper });
    await act(() => result.current.mutateAsync("new caption"));
    expect(inFeed().caption).toBe("new caption");
    expect(onPage().caption).toBe("new caption");
    expect(inProfile().caption).toBe("new caption");
  });
});

describe("useDeletePost", () => {
  it("removes the post from the feed and profile at once, leaving other posts alone", async () => {
    mocks.delete.mockResolvedValue({ data: {} });
    const { result } = renderHook(() => useDeletePost(), { wrapper });

    await act(() => result.current.mutateAsync("p1"));

    expect(qc.getQueryData(keys.feed("me")).pages[0].map((p) => p._id)).toEqual(["p2"]);
    expect(qc.getQueryData(keys.profilePosts("me", "au")).posts).toHaveLength(0);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("restores the post everywhere when the server refuses", async () => {
    mocks.delete.mockRejectedValue({ response: { status: 403, data: { message: "Not authorized to delete this post" } } });
    const { result } = renderHook(() => useDeletePost(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync("p1").catch(() => {});
    });

    expect(qc.getQueryData(keys.feed("me")).pages[0].map((p) => p._id)).toEqual(["p1", "p2"]);
    expect(onPage()._id).toBe("p1");
    expect(qc.getQueryData(keys.profilePosts("me", "au")).posts).toHaveLength(1);
    expect(toast.error).toHaveBeenCalledWith("Not authorized to delete this post");
  });
});
