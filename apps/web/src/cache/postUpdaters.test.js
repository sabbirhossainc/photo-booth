import { describe, expect, it } from "vitest";
import {
  addComment,
  insertComment,
  isEdited,
  patchComment,
  removeComment,
  replaceComment,
  setCaption,
  setLiked,
} from "./postUpdaters";

const me = { _id: "me", name: "Me", avatar: "a.png", email: "private@example.com" };
const other = (id) => ({ _id: id, name: id, avatar: null });
const base = (extra = {}) => ({ _id: "p", caption: "hi", likedByMe: false, likesCount: 0, likes: [], commentsCount: 0, ...extra });

describe("setLiked", () => {
  it("likes: flips the flag, adds one, shows me first, never leaks private fields", () => {
    const next = setLiked(base({ likesCount: 2, likes: [other("a"), other("b")] }), true, me);
    expect(next.likedByMe).toBe(true);
    expect(next.likesCount).toBe(3);
    expect(next.likes.map((u) => u._id)).toEqual(["me", "a", "b"]);
    expect(next.likes[0].email).toBeUndefined();
  });

  it("keeps the preview to three likers", () => {
    const next = setLiked(base({ likesCount: 3, likes: [other("a"), other("b"), other("c")] }), true, me);
    expect(next.likes.map((u) => u._id)).toEqual(["me", "a", "b"]);
    expect(next.likesCount).toBe(4);
  });

  it("unlikes: removes me and one from the count, never below zero", () => {
    const liked = base({ likedByMe: true, likesCount: 1, likes: [briefMe()] });
    const next = setLiked(liked, false, me);
    expect(next).toMatchObject({ likedByMe: false, likesCount: 0, likes: [] });
    expect(setLiked(base({ likedByMe: true, likesCount: 0 }), false, me).likesCount).toBe(0);
  });

  it("returns the same object when nothing changes", () => {
    const post = base();
    expect(setLiked(post, false, me)).toBe(post);
  });

  it("is reversible", () => {
    const post = base({ likesCount: 5, likes: [other("a")] });
    const round = setLiked(setLiked(post, true, me), false, me);
    expect(round).toMatchObject({ likedByMe: false, likesCount: 5 });
    expect(round.likes.map((u) => u._id)).toEqual(["a"]);
  });
});

function briefMe() {
  return { _id: "me", name: "Me", avatar: "a.png" };
}

const comment = (id, extra = {}) => ({ _id: id, text: `c ${id}`, createdAt: "2026-01-01T00:00:00.000Z", ...extra });

describe("comments", () => {
  it("adds to the list and the count when the comments are loaded", () => {
    const next = addComment(base({ comments: [comment("1")], commentsCount: 1 }), comment("2"));
    expect(next.comments.map((c) => c._id)).toEqual(["1", "2"]);
    expect(next.commentsCount).toBe(2);
  });

  it("only bumps the count for a feed copy that has no comment list", () => {
    const next = addComment(base({ commentsCount: 4 }), comment("x"));
    expect(next.comments).toBeUndefined();
    expect(next.commentsCount).toBe(5);
  });

  it("swaps a temporary comment for the server's", () => {
    const post = base({ comments: [comment("temp-1", { pending: true })], commentsCount: 1 });
    const next = replaceComment(post, "temp-1", comment("real"));
    expect(next.comments).toEqual([comment("real")]);
    expect(next.commentsCount).toBe(1);
  });

  it("removes a comment and lowers the count; unknown ids change nothing", () => {
    const post = base({ comments: [comment("1"), comment("2")], commentsCount: 2 });
    const next = removeComment(post, "1");
    expect(next.comments.map((c) => c._id)).toEqual(["2"]);
    expect(next.commentsCount).toBe(1);
    expect(removeComment(post, "nope")).toBe(post);
    expect(removeComment(base({ commentsCount: 0 }), "x").commentsCount).toBe(0);
  });

  it("puts a removed comment back where it was", () => {
    const post = base({ comments: [comment("1"), comment("2"), comment("3")], commentsCount: 3 });
    const removed = removeComment(post, "2");
    const restored = insertComment(removed, comment("2"), 1);
    expect(restored.comments.map((c) => c._id)).toEqual(["1", "2", "3"]);
    expect(restored.commentsCount).toBe(3);
    expect(insertComment(restored, comment("2"), 1)).toBe(restored);
  });

  it("edits a comment in place and detects edits", () => {
    const post = base({ comments: [comment("1")], commentsCount: 1 });
    const next = patchComment(post, "1", { text: "new", updatedAt: "2026-01-02T00:00:00.000Z" });
    expect(next.comments[0].text).toBe("new");
    expect(isEdited(next.comments[0])).toBe(true);
    expect(isEdited(comment("1"))).toBe(false);
    expect(isEdited(comment("1", { updatedAt: "2026-01-01T00:00:00.000Z" }))).toBe(false);
  });
});

describe("setCaption", () => {
  it("replaces the caption only", () => {
    expect(setCaption(base({ caption: "old", likesCount: 2 }), "new")).toMatchObject({ caption: "new", likesCount: 2 });
  });
});
