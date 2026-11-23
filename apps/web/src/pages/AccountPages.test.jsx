import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import ProfilePage from "./ProfilePage";
import ProfileEditPage from "./ProfileEditPage";
import NotificationPage from "./NotificationPage";
import { AuthContext } from "../contexts";
import { ToastContext } from "../components/toast/ToastContext";
import { keys } from "../lib/queryKeys";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), uploadImage: vi.fn() }));
vi.mock("../api", () => ({ api: mocks, session: {} }));
vi.mock("../utils/uploadImage", async (importOriginal) => ({ ...(await importOriginal()), uploadImage: mocks.uploadImage }));

const ME = { _id: "me", name: "Me", email: "me@example.com", bio: "Hello", website: "", gender: "Male", avatar: null };
const OTHER = { _id: "ot", name: "Other", bio: "Other bio", website: "javascript:alert(1)", avatar: null };

let qc;
let toast;
let setAuth;

const renderPage = (path, element, { auth = { accessToken: "t", user: ME } } = {}) => {
  const router = createMemoryRouter([{ path, element }, { path: "/profile/:id", element: <ProfilePage /> }], { initialEntries: [path.replace(":id", "ot")] });
  return render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={{ auth, setAuth }}>
        <ToastContext.Provider value={toast}>
          <RouterProvider router={router} />
        </ToastContext.Provider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  setAuth = vi.fn();
  Object.values(mocks).forEach((fn) => fn.mockReset());
  localStorage.clear();
});

const profile = (user, posts = []) => ({ data: { user, posts, postsCount: posts.length } });
const aPost = (n) => ({ _id: `p${n}`, image: `https://res.cloudinary.com/x/${n}.jpg`, caption: `post ${n}`, user: OTHER });

describe("profile page", () => {
  it("shows the real post count and a grid of the person's posts", async () => {
    mocks.get.mockResolvedValue(profile(OTHER, [aPost(1), aPost(2), aPost(3)]));
    renderPage("/profile/:id", <ProfilePage />);
    expect(await screen.findByRole("heading", { name: "Other" })).toBeInTheDocument();
    expect(screen.getByText("3 posts")).toBeInTheDocument();
    const grid = within(screen.getByRole("list", { name: "Posts by Other" }));
    expect(grid.getAllByRole("link")).toHaveLength(3);
    expect(grid.getAllByRole("link")[0]).toHaveAttribute("href", "/post/p1");
  });

  it("offers Edit profile only on your own profile", async () => {
    mocks.get.mockResolvedValue(profile(OTHER));
    const { unmount } = renderPage("/profile/:id", <ProfilePage />);
    await screen.findByRole("heading", { name: "Other" });
    expect(screen.queryByRole("link", { name: "Edit profile" })).toBeNull();
    unmount();

    // now signed in as the person whose profile this is
    const owner = { ...ME, _id: "ot" };
    mocks.get.mockResolvedValue(profile(owner));
    renderPage("/profile/:id", <ProfilePage />, { auth: { accessToken: "t", user: owner } });
    expect(await screen.findByRole("link", { name: "Edit profile" })).toHaveAttribute("href", "/edit-profile");
  });

  it("works for a signed-out visitor and never shows an email address", async () => {
    mocks.get.mockResolvedValue(profile({ ...OTHER, website: "example.com", email: "leak@example.com" }, [aPost(1)]));
    renderPage("/profile/:id", <ProfilePage />, { auth: {} });
    expect(await screen.findByRole("heading", { name: "Other" })).toBeInTheDocument();
    expect(screen.queryByText(/leak@example.com/)).toBeNull();
    expect(screen.queryByRole("link", { name: "Edit profile" })).toBeNull();
    expect(screen.getByRole("link", { name: "example.com" })).toHaveAttribute("rel", expect.stringContaining("noopener"));
  });

  it("does not turn an unsafe website into a link", async () => {
    mocks.get.mockResolvedValue(profile(OTHER));
    renderPage("/profile/:id", <ProfilePage />);
    await screen.findByRole("heading", { name: "Other" });
    expect(screen.queryByRole("link", { name: /javascript/i })).toBeNull();
  });

  it("shows a skeleton first, and a not-available message for a missing user", async () => {
    mocks.get.mockRejectedValue({ response: { status: 404, data: { message: "User not found" } } });
    renderPage("/profile/:id", <ProfilePage />);
    expect(screen.getByRole("status", { name: "Loading photos" })).toBeInTheDocument();
    expect(await screen.findByText("This profile isn't available")).toBeInTheDocument();
  });

  it("says so for someone with no posts", async () => {
    mocks.get.mockResolvedValue(profile(OTHER, []));
    renderPage("/profile/:id", <ProfilePage />);
    expect(await screen.findByText("No posts yet.")).toBeInTheDocument();
    expect(screen.getByText("0 posts")).toBeInTheDocument();
  });
});

describe("edit profile", () => {
  const open = () => renderPage("/edit-profile", <ProfileEditPage />);

  it("saves the bio, keeps the session in step, and says so", async () => {
    mocks.patch.mockResolvedValue({ data: { ...ME, bio: "New bio" } });
    const user = userEvent.setup();
    open();

    const bio = screen.getByLabelText("Bio");
    await user.clear(bio);
    await user.type(bio, "New bio");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Profile saved"));
    expect(mocks.patch).toHaveBeenCalledWith("/users/me", expect.objectContaining({ bio: "New bio", name: "Me" }));
    const update = setAuth.mock.calls[0][0];
    expect(update({ accessToken: "t", user: ME }).user.bio).toBe("New bio");
  });

  it("Save stays off until something changes", () => {
    open();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("changes the photo: uploads, saves the URL and updates the session", async () => {
    mocks.uploadImage.mockResolvedValue({ url: "https://res.cloudinary.com/x/a.jpg", publicId: "photobooth/dev/avatars/a" });
    mocks.patch.mockResolvedValue({ data: { user: { ...ME, avatar: "https://res.cloudinary.com/x/a.jpg" }, message: "ok" } });
    const user = userEvent.setup();
    open();

    await user.upload(screen.getByLabelText("Choose a profile photo"), new File(["x"], "me.png", { type: "image/png" }));

    await waitFor(() => expect(setAuth).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled(); // the new picture is the confirmation
    expect(mocks.patch).toHaveBeenCalledWith("/users/me/avatar", { avatar: "https://res.cloudinary.com/x/a.jpg", avatarPublicId: "photobooth/dev/avatars/a" });
    expect(setAuth).toHaveBeenCalled();
  });

  it("refuses an oversized photo before uploading", async () => {
    const big = new File(["x"], "big.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: 9 * 1024 * 1024 });
    const user = userEvent.setup();
    open();
    await user.upload(screen.getByLabelText("Choose a profile photo"), big);
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/5 MB/));
    expect(mocks.uploadImage).not.toHaveBeenCalled();
  });

  it("shows the server's reason when the demo account tries to change its password, and keeps the form", async () => {
    mocks.patch.mockRejectedValue({ response: { status: 403, data: { message: "The demo account's password can't be changed", code: "DEMO_READ_ONLY" } } });
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Current password"), "demo-pass");
    await user.type(screen.getAllByLabelText("New password")[0], "another-pass");
    await user.type(screen.getByLabelText("Confirm new password"), "another-pass");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("The demo account's password can't be changed"));
    expect(mocks.patch).toHaveBeenCalledWith("/users/me/password", { currentPassword: "demo-pass", newPassword: "another-pass" });
  });

  it("does not send mismatched new passwords", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Current password"), "old-pass");
    await user.type(screen.getAllByLabelText("New password")[0], "another-pass");
    await user.type(screen.getByLabelText("Confirm new password"), "different");
    await user.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("The passwords don't match")).toBeInTheDocument();
    expect(mocks.patch).not.toHaveBeenCalled();
  });
});

describe("notifications", () => {
  const note = (id, type, isRead, extra = {}) => ({
    _id: id, type, isRead, postId: type === "poke" ? undefined : "p1", fromUserId: "ot", fromUser: OTHER, createdAt: "2026-01-01T00:00:00.000Z", ...extra,
  });
  const open = () => renderPage("/notification", <NotificationPage />);

  it("marks unread ones with a dot, marks them read on the server, and clears the badge", async () => {
    mocks.get.mockResolvedValue({ data: [note("n1", "like", false), note("n2", "comment", false), note("n3", "like", true)] });
    mocks.post.mockResolvedValue({ data: {} });
    qc.setQueryData(keys.unreadCount("me"), 2);
    open();

    expect(await screen.findByRole("link", { name: /liked your post, unread/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /replied to your post, unread/ })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /liked your post$/ })).toHaveLength(1); // the already-read one

    await waitFor(() => expect(mocks.post).toHaveBeenCalledWith("/notifications/read-all"));
    expect(qc.getQueryData(keys.unreadCount("me"))).toBe(0);
    // the dots stay while you look at them
    expect(screen.getByRole("link", { name: /replied to your post, unread/ })).toBeInTheDocument();
  });

  it("does not call the server when there is nothing unread", async () => {
    mocks.get.mockResolvedValue({ data: [note("n1", "like", true)] });
    open();
    await screen.findByRole("link", { name: /liked your post/ });
    expect(mocks.post).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Mark all as read" })).toBeNull();
  });

  it("Mark all as read clears the dots", async () => {
    mocks.get.mockResolvedValue({ data: [note("n1", "like", false)] });
    mocks.post.mockResolvedValue({ data: {} });
    const user = userEvent.setup();
    open();
    await user.click(await screen.findByRole("button", { name: "Mark all as read" }));
    expect(screen.queryByRole("link", { name: /unread/ })).toBeNull();
  });

  it("links a like or reply to its post and a poke to the person", async () => {
    mocks.get.mockResolvedValue({ data: [note("n1", "like", true), note("n2", "poke", true)] });
    open();
    expect(await screen.findByRole("link", { name: /liked your post/ })).toHaveAttribute("href", "/post/p1");
    expect(screen.getByRole("link", { name: /poked you/ })).toHaveAttribute("href", "/profile/ot");
  });

  it("explains an empty list and offers Try again on failure", async () => {
    mocks.get.mockResolvedValue({ data: [] });
    const { unmount } = open();
    expect(await screen.findByText(/No notifications yet/)).toBeInTheDocument();
    unmount();

    mocks.get.mockRejectedValue({ request: {}, code: "ERR_NETWORK" });
    open();
    expect(await screen.findByText("Couldn't load notifications")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
