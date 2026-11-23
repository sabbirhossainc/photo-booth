import { describe, expect, it } from "vitest";
import { act, render } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import QueryProvider from "./QueryProvider";
import { AuthContext } from "../contexts";
import { keys } from "../lib/queryKeys";

const renderWith = (client, auth) => {
  const tree = (value) => (
    <AuthContext.Provider value={{ auth: value, setAuth: () => {} }}>
      <QueryProvider client={client}>
        <div />
      </QueryProvider>
    </AuthContext.Provider>
  );
  const view = render(tree(auth));
  return { rerenderWith: (value) => act(() => view.rerender(tree(value))) };
};

describe("QueryProvider", () => {
  it("empties the cache when the user logs out", () => {
    const client = new QueryClient();
    const { rerenderWith } = renderWith(client, { user: { _id: "u1" }, accessToken: "t" });
    client.setQueryData(keys.feed("u1"), { pages: [[{ _id: "a", likedByMe: true }]], pageParams: [null] });

    rerenderWith({});

    expect(client.getQueryCache().getAll()).toHaveLength(0);
  });

  it("empties the cache when another account logs in, so likedByMe cannot leak", () => {
    const client = new QueryClient();
    const { rerenderWith } = renderWith(client, { user: { _id: "u1" } });
    client.setQueryData(keys.feed("u1"), { pages: [[{ _id: "a", likedByMe: true }]], pageParams: [null] });

    rerenderWith({ user: { _id: "u2" } });

    expect(client.getQueryData(keys.feed("u1"))).toBeUndefined();
  });

  it("keeps the cache while the same user stays signed in", () => {
    const client = new QueryClient();
    const { rerenderWith } = renderWith(client, { user: { _id: "u1" }, accessToken: "t1" });
    client.setQueryData(keys.feed("u1"), { pages: [[{ _id: "a" }]], pageParams: [null] });

    rerenderWith({ user: { _id: "u1" }, accessToken: "t2" }); // tokens refreshed

    expect(client.getQueryData(keys.feed("u1"))).toBeDefined();
  });
});
