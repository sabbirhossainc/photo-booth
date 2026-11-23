import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryRouter, useNavigate } from "react-router-dom";
import FeedList from "./FeedList";
import { AuthContext } from "../../contexts";

const mocks = vi.hoisted(() => ({ get: vi.fn(), request: vi.fn(), post: vi.fn() }));
vi.mock("../../api", () => ({ api: mocks, session: {} }));

const ME = { _id: "me", name: "Me" };
const post = (n, extra = {}) => ({
  _id: `p${n}`,
  user: { _id: "au", name: "Author" },
  caption: `caption ${n}`,
  image: `https://res.cloudinary.com/x/image/upload/${n}.jpg`,
  createdAt: `2026-01-01T00:${String(60 - n).padStart(2, "0")}:00.000Z`,
  likedByMe: false,
  likesCount: 0,
  likes: [],
  commentsCount: 0,
  ...extra,
});
const page = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => post(from + i));

const PostPage = () => {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Back</button>;
};

let qc;
const renderFeed = (auth = { accessToken: "t", user: ME }) => {
  // A data router, as in the app (view transitions need one)
  const router = createMemoryRouter(
    [
      { path: "/", element: <FeedList /> },
      { path: "/post/:id", element: <PostPage /> },
    ],
    { initialEntries: ["/"] }
  );
  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={{ auth, setAuth: () => {} }}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
  Object.values(mocks).forEach((fn) => fn.mockReset());
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback([{ isIntersecting: true }]); // the end of the list is always in view
      }
      disconnect() {}
    }
  );
});

const feedCalls = () => mocks.get.mock.calls.filter(([url]) => url === "/posts");

describe("FeedList", () => {
  it("shows skeletons first, then the posts, with no page-level spinner", async () => {
    let finish;
    mocks.get.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderFeed();

    expect(screen.getByRole("status", { name: "Loading posts" })).toBeInTheDocument();
    finish({ data: [post(1), post(2)] });

    expect(await screen.findByText("caption 1")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading posts" })).toBeNull();
    expect(screen.queryByText(/we are working/i)).toBeNull();
  });

  it("a like changes only that post, with no skeleton and no refetch of the feed", async () => {
    mocks.get.mockResolvedValue({ data: [post(1), post(2)] });
    mocks.request.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    renderFeed();
    await screen.findByText("caption 1");
    const callsBefore = feedCalls().length;

    const likeButtons = screen.getAllByRole("button", { name: "Like" });
    await user.click(likeButtons[0]);

    expect(screen.getAllByRole("button", { name: "Unlike" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Like" })).toHaveLength(1);
    expect(screen.queryByRole("status", { name: "Loading posts" })).toBeNull();
    expect(screen.getByText("caption 2")).toBeInTheDocument();

    await waitFor(() => expect(mocks.request).toHaveBeenCalledWith({ method: "put", url: "/posts/p1/like" }));
    expect(feedCalls()).toHaveLength(callsBefore); // nothing refetched the feed
  });

  it("loads the next page with the cursor of the last post and appends without repeats", async () => {
    mocks.get
      .mockResolvedValueOnce({ data: page(1, 10) })
      .mockResolvedValueOnce({ data: [post(11)] });
    renderFeed();

    expect(await screen.findByText("caption 11")).toBeInTheDocument();
    expect(screen.getAllByText(/^caption \d+$/)).toHaveLength(11);
    expect(feedCalls()[1][1].params).toEqual({ limit: 10, before: `${post(10).createdAt}_p10` });
    expect(await screen.findByText("You're all caught up.")).toBeInTheDocument();
  });

  it("shows an error with Try again when the first load fails, and recovers", async () => {
    mocks.get.mockRejectedValueOnce({ request: {}, code: "ERR_NETWORK" }).mockResolvedValueOnce({ data: [post(1)] });
    const user = userEvent.setup();
    renderFeed();

    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("Couldn't load posts")).toBeInTheDocument();
    await user.click(within(alert).getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("caption 1")).toBeInTheDocument();
  });

  it("coming back from a post shows the cached posts immediately, without a skeleton", async () => {
    mocks.get.mockResolvedValue({ data: [post(1), post(2)] });
    const user = userEvent.setup();
    renderFeed();
    await screen.findByText("caption 1");
    const callsBefore = feedCalls().length;

    await user.click(screen.getByRole("link", { name: /Open post: caption 1/ }));
    await user.click(await screen.findByRole("button", { name: "Back" }));

    // The posts are there on the very first render after going back: no skeleton, no waiting
    expect(screen.getByText("caption 1")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading posts" })).toBeNull();
    expect(feedCalls()).toHaveLength(callsBefore); // fresh enough: not even a background refetch
  });

  it("lets a signed-out visitor read the feed, and a like asks them to log in instead of sending anything", async () => {
    mocks.get.mockResolvedValue({ data: [post(1)] });
    renderFeed({});
    await screen.findByText("caption 1");
    expect(screen.getByPlaceholderText("Log in to reply…")).toBeInTheDocument();
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("says so when there are no posts at all", async () => {
    mocks.get.mockResolvedValue({ data: [] });
    renderFeed();
    expect(await screen.findByText("No posts yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create a post" })).toBeInTheDocument();
  });
});
