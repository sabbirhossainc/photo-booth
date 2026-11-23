import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ComposerForm from "./ComposerForm";
import { AuthContext } from "../../contexts";
import { ToastContext } from "../toast/ToastContext";
import { keys } from "../../lib/queryKeys";
import { prependToFeed } from "../../queries/useCreatePost";

const mocks = vi.hoisted(() => ({ post: vi.fn(), uploadImage: vi.fn() }));
vi.mock("../../api", () => ({ api: mocks, session: {} }));
vi.mock("../../utils/uploadImage", async (importOriginal) => ({
  ...(await importOriginal()),
  uploadImage: mocks.uploadImage,
}));

const ME = { _id: "me", name: "Me", avatar: null };
const existing = (id) => ({ _id: id, caption: id, user: ME });

let qc;
let toast;
let onDone;

const renderComposer = () =>
  render(
    <QueryClientProvider client={qc}>
      <AuthContext.Provider value={{ auth: { accessToken: "t", user: ME }, setAuth: () => {} }}>
        <ToastContext.Provider value={toast}>
          <ComposerForm onDone={onDone} />
        </ToastContext.Provider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );

const image = (name = "pic.png", size = 1000, type = "image/png") => {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
};

beforeEach(() => {
  qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  toast = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
  onDone = vi.fn();
  mocks.post.mockReset();
  mocks.uploadImage.mockReset();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("ComposerForm", () => {
  it("publishes: uploads the photo, creates the post with its size, and puts it at the top of the feed", async () => {
    qc.setQueryData(keys.feed("me"), { pages: [[existing("old1"), existing("old2")], [existing("old3")]], pageParams: [null, "c"] });
    mocks.uploadImage.mockResolvedValue({ url: "https://res.cloudinary.com/x/image/upload/n.jpg", publicId: "photobooth/dev/posts/n", width: 800, height: 1000 });
    mocks.post.mockResolvedValue({ data: { _id: "new1", caption: "Sunset", user: ME } });
    const user = userEvent.setup();
    renderComposer();

    await user.upload(screen.getByLabelText("Choose a photo"), image());
    expect(await screen.findByAltText("Preview of your photo")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Caption"), "  Sunset  ");
    await user.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mocks.post).toHaveBeenCalledWith("/posts", {
      caption: "Sunset",
      image: "https://res.cloudinary.com/x/image/upload/n.jpg",
      imagePublicId: "photobooth/dev/posts/n",
      width: 800,
      height: 1000,
    });
    const pages = qc.getQueryData(keys.feed("me")).pages;
    expect(pages[0].map((p) => p._id)).toEqual(["new1", "old1", "old2"]);
    expect(pages[1].map((p) => p._id)).toEqual(["old3"]);
    expect(toast.success).toHaveBeenCalledWith("Posted");
  });

  it("asks for a photo and sends nothing when there is none", async () => {
    const user = userEvent.setup();
    renderComposer();
    await user.click(screen.getByRole("button", { name: "Post" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Choose a photo to post");
    expect(mocks.uploadImage).not.toHaveBeenCalled();
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("rejects a file over 5 MB before uploading anything", async () => {
    const user = userEvent.setup();
    renderComposer();
    await user.upload(screen.getByLabelText("Choose a photo"), image("big.png", 7 * 1024 * 1024));
    expect(await screen.findByRole("alert")).toHaveTextContent("5 MB");
    expect(screen.queryByAltText("Preview of your photo")).toBeNull();
    expect(mocks.uploadImage).not.toHaveBeenCalled();
  });

  it("rejects a file that is not an image", async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderComposer();
    await user.upload(screen.getByLabelText("Choose a photo"), image("notes.pdf", 100, "application/pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/image file/i);
    expect(mocks.uploadImage).not.toHaveBeenCalled();
  });

  it("shows a busy button and ignores a second press while uploading", async () => {
    let finish;
    mocks.uploadImage.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    renderComposer();
    await user.upload(screen.getByLabelText("Choose a photo"), image());
    await user.click(screen.getByRole("button", { name: "Post" }));

    const busy = await screen.findByRole("button", { name: "Posting…" });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");
    await user.click(busy);
    expect(mocks.uploadImage).toHaveBeenCalledTimes(1);

    mocks.post.mockResolvedValue({ data: { _id: "n", user: ME } });
    finish({ url: "u", publicId: "p" });
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("keeps the photo and caption and shows the reason when the server refuses", async () => {
    mocks.uploadImage.mockResolvedValue({ url: "u", publicId: "p" });
    mocks.post.mockRejectedValue({ response: { status: 400, data: { message: "A valid uploaded image is required" } } });
    const user = userEvent.setup();
    renderComposer();
    await user.upload(screen.getByLabelText("Choose a photo"), image());
    await user.type(screen.getByLabelText("Caption"), "Keep me");
    await user.click(screen.getByRole("button", { name: "Post" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A valid uploaded image is required");
    expect(screen.getByLabelText("Caption")).toHaveValue("Keep me");
    expect(screen.getByAltText("Preview of your photo")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Post" })).not.toBeDisabled();
  });

  it("lets the photo be removed again", async () => {
    const user = userEvent.setup();
    renderComposer();
    await user.upload(screen.getByLabelText("Choose a photo"), image());
    await user.click(await screen.findByRole("button", { name: "Remove photo" }));
    expect(screen.queryByAltText("Preview of your photo")).toBeNull();
    expect(screen.getByRole("button", { name: "Add a photo" })).toBeInTheDocument();
  });
});

describe("prependToFeed", () => {
  it("leaves an empty cache alone and does not add the same post twice", () => {
    expect(prependToFeed(undefined, existing("a"))).toBeUndefined();
    const data = { pages: [[existing("a")]], pageParams: [null] };
    expect(prependToFeed(data, existing("a"))).toBe(data);
  });
});
