import { beforeEach, describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { findCachedPost, patchPost, removePost, restoreSnapshot, snapshotPosts } from "./patchPost";
import { keys } from "../lib/queryKeys";

const post = (id, extra = {}) => ({ _id: id, caption: `post ${id}`, likesCount: 0, likedByMe: false, ...extra });

let qc;
const ME = "u1";

beforeEach(() => {
  qc = new QueryClient();
  qc.setQueryData(keys.feed(ME), { pages: [[post("a"), post("b")], [post("c")]], pageParams: [null, "x"] });
  qc.setQueryData(keys.post(ME, "b"), post("b", { comments: [] }));
  qc.setQueryData(keys.profilePosts(ME, "author"), { user: { _id: "author" }, posts: [post("b"), post("d")], postsCount: 2 });
});

const like = (p) => ({ ...p, likedByMe: true, likesCount: p.likesCount + 1 });

describe("patchPost", () => {
  it("updates a post in the feed, the post page and the profile grid at once", () => {
    patchPost(qc, "b", like);
    expect(qc.getQueryData(keys.feed(ME)).pages[0][1]).toMatchObject({ likedByMe: true, likesCount: 1 });
    expect(qc.getQueryData(keys.post(ME, "b"))).toMatchObject({ likedByMe: true, likesCount: 1 });
    expect(qc.getQueryData(keys.profilePosts(ME, "author")).posts[0]).toMatchObject({ likedByMe: true, likesCount: 1 });
  });

  it("leaves every other post untouched, and keeps object identity for them", () => {
    const before = qc.getQueryData(keys.feed(ME)).pages[0][0];
    patchPost(qc, "b", like);
    expect(qc.getQueryData(keys.feed(ME)).pages[0][0]).toBe(before);
    expect(qc.getQueryData(keys.feed(ME)).pages[1][0].likedByMe).toBe(false);
    expect(qc.getQueryData(keys.profilePosts(ME, "author")).posts[1].likedByMe).toBe(false);
  });

  it("does nothing, and creates nothing, for a post that is cached nowhere", () => {
    patchPost(qc, "zzz", like);
    expect(qc.getQueryData(keys.post(ME, "zzz"))).toBeUndefined();
    expect(qc.getQueryData(keys.feed(ME)).pages.flat().some((p) => p.likedByMe)).toBe(false);
  });

  it("does not fail when nothing is cached at all", () => {
    expect(() => patchPost(new QueryClient(), "a", like)).not.toThrow();
  });

  it("keeps the feed's page structure and paging info", () => {
    patchPost(qc, "c", like);
    const data = qc.getQueryData(keys.feed(ME));
    expect(data.pages).toHaveLength(2);
    expect(data.pageParams).toEqual([null, "x"]);
  });
});

describe("removePost", () => {
  it("removes it from the feed and the profile grid and drops its page", () => {
    removePost(qc, "b");
    expect(qc.getQueryData(keys.feed(ME)).pages.flat().map((p) => p._id)).toEqual(["a", "c"]);
    const profile = qc.getQueryData(keys.profilePosts(ME, "author"));
    expect(profile.posts.map((p) => p._id)).toEqual(["d"]);
    expect(profile.postsCount).toBe(1);
    expect(qc.getQueryData(keys.post(ME, "b"))).toBeUndefined();
  });

  it("can be undone from a snapshot", () => {
    const snapshot = snapshotPosts(qc);
    removePost(qc, "b");
    restoreSnapshot(qc, snapshot);
    expect(qc.getQueryData(keys.feed(ME)).pages.flat().map((p) => p._id)).toEqual(["a", "b", "c"]);
    expect(qc.getQueryData(keys.post(ME, "b"))._id).toBe("b");
    expect(qc.getQueryData(keys.profilePosts(ME, "author")).posts).toHaveLength(2);
  });
});

describe("findCachedPost", () => {
  it("finds a post from the feed or a profile grid", () => {
    expect(findCachedPost(qc, "c")._id).toBe("c");
    expect(findCachedPost(qc, "d")._id).toBe("d");
    expect(findCachedPost(qc, "nope")).toBeUndefined();
  });
});
