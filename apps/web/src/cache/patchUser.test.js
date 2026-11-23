import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { patchUserEverywhere } from "./patchUser";
import { keys } from "../lib/queryKeys";

describe("patchUserEverywhere", () => {
  it("renames the author on posts and replies everywhere, leaving other people alone", () => {
    const qc = new QueryClient();
    const me = { _id: "me", name: "Old", avatar: null };
    const other = { _id: "o", name: "Other", avatar: null };
    qc.setQueryData(keys.feed("me"), { pages: [[{ _id: "p1", user: me }, { _id: "p2", user: other }]], pageParams: [null] });
    qc.setQueryData(keys.post("me", "p2"), {
      _id: "p2", user: other, comments: [{ _id: "c1", userId: "me", user: me }, { _id: "c2", userId: "o", user: other }],
    });
    qc.setQueryData(keys.profilePosts("me", "me"), { user: { ...me, bio: "hi" }, posts: [{ _id: "p1", user: me }], postsCount: 1 });

    patchUserEverywhere(qc, { _id: "me", name: "New Name", avatar: "https://x/a.png", email: "private@example.com" });

    const feed = qc.getQueryData(keys.feed("me")).pages[0];
    expect(feed[0].user).toMatchObject({ name: "New Name", avatar: "https://x/a.png" });
    expect(feed[0].user.email).toBeUndefined();
    expect(feed[1].user.name).toBe("Other");
    const page = qc.getQueryData(keys.post("me", "p2"));
    expect(page.comments[0].user.name).toBe("New Name");
    expect(page.comments[1].user.name).toBe("Other");
    expect(qc.getQueryData(keys.profilePosts("me", "me")).user.name).toBe("New Name");
    expect(qc.getQueryData(keys.profilePosts("me", "me")).user.bio).toBe("hi");
  });

  it("does nothing when nothing is cached", () => {
    expect(() => patchUserEverywhere(new QueryClient(), { _id: "me", name: "x" })).not.toThrow();
  });
});
