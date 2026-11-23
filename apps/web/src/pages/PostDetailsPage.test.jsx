import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, RouterProvider, createMemoryRouter, useLocation } from "react-router-dom";
import PostDetailsPage from "./PostDetailsPage";
import AuthPromptProvider from "../providers/AuthPromptProvider";
import { AuthContext } from "../contexts";
import { ToastContext } from "../components/toast/ToastContext";
import { getReturnPath } from "../utils/returnTo";

const mocks = vi.hoisted(() => ({ get: vi.fn(), request: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("../api", () => ({ api: mocks, session: {} }));

const ME = { _id: "me", name: "Me", avatar: null };
const AUTHOR = { _id: "au", name: "Author", avatar: null };

const comment = (id, userId, text, extra = {}) => ({
  _id: id, postId: "p1", userId, text, createdAt: "2026-01-01T00:00:00.000Z", user: { _id: userId, name: userId === "me" ? "Me" : "Other" }, ...extra,
});
const fullPost = (extra = {}) => ({
  _id: "p1", user: AUTHOR, caption: "Sunset at the pier", image: "https://res.cloudinary.com/x/image/upload/1.jpg",
  createdAt: "2026-01-01T00:00:00.000Z", likedByMe: false, likesCount: 2, likes: [], commentsCount: 2,
  comments: [comment("c1", "me", "my reply"), comment("c2", "other", "their reply")], ...extra,
});

let toast;
const Where = () => {
  const location = useLocation();
  return <p data-testid="where">{`${location.pathname}|${getReturnPath(location)}`}</p>;
};

const renderPage = ({ auth, post = fullPost() } = {}) => {
  mocks.get.mockImplementation(async (url) => {
    if (url === "/posts/p1") return post instanceof Error ? Promise.reject(post) : { data: post };
    if (url.startsWith("/posts/user/")) return { data: { user: AUTHOR, posts: [post], postsCount: 1 } };
    throw new Error(`unexpected GET ${url}`);
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 }, mutations: { retry: false } } });
  // Providers that navigate sit inside the router, as in the app
  const router = createMemoryRouter(
    [
      {
        element: (
          <AuthPromptProvider>
            <Outlet />
          </AuthPromptProvider>
        ),
        children: [
          { path: "/", element: <p>The feed</p> },
          { path: "/post/:id", element: <PostDetailsPage /> },
          { path: "/login", element: <Where /> },
        ],
      },
    ],
    { initialEntries: ["/post/p1"] }
  );
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{ auth: auth ?? { accessToken: "t", user: ME }, setAuth: () => {} }}>
        <ToastContext.Provider value={toast}>
          <RouterProvider router={router} />
        </ToastContext.Provider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  Object.values(mocks).forEach((fn) => fn.mockReset());
});

describe("post page", () => {
  it("shows a skeleton, then the post with its replies", async () => {
    renderPage();
    expect(screen.getByRole("status", { name: "Loading replies" })).toBeInTheDocument();
    expect(await screen.findByText("Sunset at the pier")).toBeInTheDocument();
    const replies = within(screen.getByRole("list", { name: "Replies" }));
    expect(replies.getByText("my reply")).toBeInTheDocument();
    expect(replies.getByText("their reply")).toBeInTheDocument();
  });

  it("says so when the post does not exist", async () => {
    renderPage({ post: Object.assign(new Error("nf"), { response: { status: 404, data: { message: "Post not found" } } }) });
    expect(await screen.findByText("This post isn't available")).toBeInTheDocument();
  });

  it("shows a Retry when the server fails", async () => {
    renderPage({ post: Object.assign(new Error("boom"), { response: { status: 500, data: {} } }) });
    expect(await screen.findByText("Couldn't load this post")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("owner controls", () => {
  it("the author of a reply can edit and delete it; nobody else is offered those", async () => {
    renderPage();
    await screen.findByText("my reply");
    // exactly one reply menu: the one on my own reply
    expect(screen.getAllByRole("button", { name: "Reply options" })).toHaveLength(1);
    // I am not the post's author, so there is no post menu either
    expect(screen.queryByRole("button", { name: "Post options" })).toBeNull();
  });

  it("the post's author gets the post menu", async () => {
    renderPage({ auth: { accessToken: "t", user: AUTHOR } });
    await screen.findByText("Sunset at the pier");
    expect(screen.getByRole("button", { name: "Post options" })).toBeInTheDocument();
  });

  it("a reply is edited in place and marked edited", async () => {
    mocks.patch.mockResolvedValue({ data: { comment: { _id: "c1", text: "better reply", updatedAt: "2026-01-02T00:00:00.000Z" } } });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("my reply");

    await user.click(screen.getByRole("button", { name: "Reply options" }));
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const box = screen.getByRole("textbox", { name: "Edit reply" });
    await user.clear(box);
    await user.type(box, "better reply");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("better reply")).toBeInTheDocument();
    expect(screen.getByText("· edited")).toBeInTheDocument();
    expect(mocks.patch).toHaveBeenCalledWith("/posts/comment/c1", { text: "better reply" });
  });

  it("deleting a reply asks first, then removes it and lowers the count", async () => {
    mocks.delete.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("my reply");

    await user.click(screen.getByRole("button", { name: "Reply options" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(mocks.delete).not.toHaveBeenCalled(); // not before confirming
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByText("my reply")).toBeNull());
    expect(screen.getByText("1 reply")).toBeInTheDocument();
    expect(mocks.delete).toHaveBeenCalledWith("/posts/comment/c1");
  });

  it("deleting the post from its own page goes back to the feed", async () => {
    mocks.delete.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    renderPage({ auth: { accessToken: "t", user: AUTHOR } });
    await screen.findByText("Sunset at the pier");

    await user.click(screen.getByRole("button", { name: "Post options" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));

    expect(await screen.findByText("The feed")).toBeInTheDocument();
    expect(mocks.delete).toHaveBeenCalledWith("/posts/p1");
  });
});

describe("replying", () => {
  it("cannot send an empty reply", async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("my reply");
    const send = screen.getByRole("button", { name: "Send reply" });
    expect(send).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "   ");
    expect(send).toBeDisabled();
    await user.keyboard("{Enter}");
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("sends with Enter, shows the reply at once and clears the box", async () => {
    mocks.post.mockResolvedValue({ data: { comment: comment("c9", "me", "Nice shot") } });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("my reply");

    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Nice shot{Enter}");

    expect(await screen.findByText("Nice shot")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("");
    expect(mocks.post).toHaveBeenCalledWith("/posts/p1/comment", { text: "Nice shot" });
    expect(screen.getByText("3 replies")).toBeInTheDocument();
  });

  it("gives the text back and removes the reply when sending fails", async () => {
    mocks.post.mockRejectedValue({ response: { status: 400, data: { message: "Comment text is required" } } });
    const user = userEvent.setup();
    renderPage();
    await screen.findByText("my reply");

    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Will fail{Enter}");

    await waitFor(() => expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("Will fail"));
    expect(screen.queryByText("Will fail", { selector: "p" })).toBeNull();
    expect(screen.getByText("2 replies")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Comment text is required");
  });
});

describe("signed-out visitor", () => {
  it("can read the post and its replies", async () => {
    renderPage({ auth: {} });
    expect(await screen.findByText("Sunset at the pier")).toBeInTheDocument();
    expect(screen.getByText("their reply")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reply options" })).toBeNull();
  });

  it("is asked to log in when pressing like, and returns to the same post afterwards", async () => {
    const user = userEvent.setup();
    renderPage({ auth: {} });
    await screen.findByText("Sunset at the pier");

    await user.click(screen.getAllByRole("button", { name: "Like" })[0]);
    expect(await screen.findByRole("dialog", { name: "Log in to continue" })).toBeInTheDocument();
    expect(mocks.request).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByTestId("where")).toHaveTextContent("/login|/post/p1");
  });
});
