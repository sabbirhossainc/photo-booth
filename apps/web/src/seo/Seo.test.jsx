import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, RouterProvider, createMemoryRouter } from "react-router-dom";
import Seo from "./Seo";
import { removeStaticSeo } from "./removeStaticSeo";
import { buildMeta } from "./seoCore";
import { SITE_URL } from "./site";
import NotFoundPage from "../pages/NotFoundPage";
import NotificationPage from "../pages/NotificationPage";
import PostDetailsPage from "../pages/PostDetailsPage";
import LoginPage from "../pages/LoginPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import { AuthContext } from "../contexts";

const mocks = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../api", () => ({ api: mocks, session: {} }));

const head = () => document.head;
const one = (selector) => head().querySelectorAll(selector);
const content = (selector) => head().querySelector(selector)?.getAttribute("content");

beforeEach(() => {
  head().innerHTML = "";
  Object.values(mocks).forEach((fn) => fn.mockReset());
});

describe("removeStaticSeo", () => {
  const STATIC = `<title>Static</title><!--seo:start--><meta name="description" content="static" /><link rel="canonical" href="https://x/" /><!--seo:end--><meta name="viewport" content="width=device-width" />`;

  it("removes the default tags between the markers and keeps everything else", () => {
    head().innerHTML = STATIC;
    expect(removeStaticSeo()).toBe(4);
    expect(one('meta[name="description"]')).toHaveLength(0);
    expect(one('link[rel="canonical"]')).toHaveLength(0);
    expect(one('meta[name="viewport"]')).toHaveLength(1);
  });
  it("does nothing when there are no markers", () => {
    head().innerHTML = '<meta name="description" content="keep" />';
    expect(removeStaticSeo()).toBe(0);
    expect(one('meta[name="description"]')).toHaveLength(1);
  });
});

const renderRoutes = (routes, entry, auth = {}) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={{ auth, setAuth: () => {} }}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
  return router;
};

describe("Seo", () => {
  it("writes a unique title, description, canonical, Open Graph and Twitter tags, once each", async () => {
    renderRoutes([{ path: "/", element: <Seo title="Hello" description="A description" path="/" /> }], "/");
    await waitFor(() => expect(document.title).toBe("Hello | Photo Booth"));
    expect(one("title")).toHaveLength(1);
    expect(one('meta[name="description"]')).toHaveLength(1);
    expect(content('meta[name="description"]')).toBe("A description");
    expect(one('link[rel="canonical"]')).toHaveLength(1);
    expect(head().querySelector('link[rel="canonical"]').getAttribute("href")).toBe(`${SITE_URL}/`);
    expect(content('meta[property="og:title"]')).toBe("Hello | Photo Booth");
    expect(content('meta[property="og:image"]')).toBe(`${SITE_URL}/og-default.png`);
    expect(content('meta[property="og:image:width"]')).toBe("1200");
    expect(content('meta[name="twitter:card"]')).toBe("summary_large_image");
  });

  it("changes the title and description when the user moves to another page", async () => {
    const user = userEvent.setup();
    renderRoutes(
      [
        { path: "/", element: (<><Seo title="Feed" description="The feed" path="/" /><Link to="/profile">go</Link></>) },
        { path: "/profile", element: <Seo title="Ada" description="Ada's profile" path="/profile" /> },
      ],
      "/"
    );
    await waitFor(() => expect(document.title).toBe("Feed | Photo Booth"));
    await user.click(screen.getByText("go"));
    await waitFor(() => expect(document.title).toBe("Ada | Photo Booth"));
    expect(content('meta[name="description"]')).toBe("Ada's profile");
    expect(one("title")).toHaveLength(1);
    expect(one('meta[name="description"]')).toHaveLength(1);
  });

  it("marks a page noindex and gives it no canonical URL", async () => {
    renderRoutes([{ path: "/", element: <Seo meta={buildMeta({ siteUrl: SITE_URL, path: "/x", title: "Private", noindex: true })} /> }], "/");
    await waitFor(() => expect(content('meta[name="robots"]')).toBe("noindex, nofollow"));
    expect(one('link[rel="canonical"]')).toHaveLength(0);
  });

  it("adds structured data that cannot break out of its script tag", async () => {
    renderRoutes([{ path: "/", element: <Seo title="x" jsonLd={{ "@type": "WebSite", name: "</script><b>" }} /> }], "/");
    const script = await waitFor(() => {
      const found = document.querySelector('script[type="application/ld+json"]');
      expect(found).not.toBeNull();
      return found;
    });
    expect(JSON.parse(script.textContent).name).toBe("</script><b>");
  });
});

describe("page metadata", () => {
  it("the not-found page is noindex", async () => {
    renderRoutes([{ path: "*", element: <NotFoundPage /> }], "/nope");
    await waitFor(() => expect(document.title).toBe("Page not found | Photo Booth"));
    expect(content('meta[name="robots"]')).toBe("noindex, nofollow");
  });

  it("private pages are noindex", async () => {
    mocks.get.mockResolvedValue({ data: [] });
    renderRoutes([{ path: "/notification", element: <NotificationPage /> }], "/notification", { accessToken: "t", user: { _id: "me" } });
    await waitFor(() => expect(document.title).toBe("Notifications | Photo Booth"));
    expect(content('meta[name="robots"]')).toBe("noindex, nofollow");
  });

  it("the reset page is noindex in every state", async () => {
    renderRoutes([{ path: "/reset-password", element: <ResetPasswordPage /> }], "/reset-password");
    await waitFor(() => expect(document.title).toBe("Reset password | Photo Booth"));
    expect(content('meta[name="robots"]')).toBe("noindex, nofollow");
  });

  it("the login page is indexable", async () => {
    renderRoutes([{ path: "/login", element: <LoginPage /> }], "/login");
    await waitFor(() => expect(document.title).toBe("Log in | Photo Booth"));
    expect(one('meta[name="robots"]')).toHaveLength(0);
    expect(head().querySelector('link[rel="canonical"]').getAttribute("href")).toBe(`${SITE_URL}/login`);
  });

  it("a post page describes that post: author, caption, image, canonical, and matching JSON-LD", async () => {
    mocks.get.mockImplementation(async (url) => {
      if (url === "/posts/p1") {
        return {
          data: {
            _id: "p1", caption: "Sunset at the pier", image: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
            createdAt: "2026-01-01T10:00:00.000Z", user: { _id: "u1", name: "Ada" }, likesCount: 1, commentsCount: 0, comments: [], likes: [],
          },
        };
      }
      return { data: { user: { _id: "u1", name: "Ada" }, posts: [], postsCount: 0 } };
    });
    renderRoutes([{ path: "/post/:id", element: <PostDetailsPage /> }], "/post/p1", { accessToken: "t", user: { _id: "me", name: "Me" } });

    await waitFor(() => expect(document.title).toBe("Ada: Sunset at the pier | Photo Booth"));
    expect(content('meta[name="description"]')).toBe("Sunset at the pier");
    expect(head().querySelector('link[rel="canonical"]').getAttribute("href")).toBe(`${SITE_URL}/post/p1`);
    expect(content('meta[property="og:image"]')).toContain("c_fill,w_1200,h_630");
    const ld = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
    expect(ld).toMatchObject({ "@type": "SocialMediaPosting", author: { name: "Ada" }, datePublished: "2026-01-01T10:00:00.000Z" });
    expect(screen.getByText("Sunset at the pier")).toBeInTheDocument(); // structured data matches the visible page
  });

  it("a post that no longer exists is noindex", async () => {
    mocks.get.mockRejectedValue({ response: { status: 404, data: { message: "Post not found" } } });
    renderRoutes([{ path: "/post/:id", element: <PostDetailsPage /> }], "/post/gone");
    await waitFor(() => expect(document.title).toBe("Post not available | Photo Booth"));
    expect(content('meta[name="robots"]')).toBe("noindex, nofollow");
  });
});
