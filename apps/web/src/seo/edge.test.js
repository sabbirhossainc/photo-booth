import { describe, expect, it, vi } from "vitest";
import { handleLinkPreview, injectMeta, isCrawler, parsePath } from "../../../../netlify/edge-functions/lib/linkPreview.js";
import { buildSitemap, handleSitemap, MAX_POSTS } from "../../../../netlify/edge-functions/lib/sitemap.js";

const SITE = "https://photobooth-hub.netlify.app";
const ID = "a".repeat(24);
const INDEX_HTML = `<!doctype html><html><head><title>Default</title>
<!--seo:start-->
<title>Photo Booth - Share your moments</title><meta name="description" content="default" />
<!--seo:end-->
</head><body><div id="root"></div></body></html>`;

const post = {
  _id: ID,
  caption: "Sunset at the pier",
  image: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
  createdAt: "2026-01-01T10:00:00.000Z",
  user: { _id: "b".repeat(24), name: "Ada" },
};

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const bot = "Mozilla/5.0 (compatible; Twitterbot/1.0)";
const browser = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36";

const request = (path, userAgent) => new Request(`${SITE}${path}`, { headers: { "user-agent": userAgent } });
const context = () => ({ next: vi.fn(async () => new Response(INDEX_HTML, { headers: { "content-type": "text/html", "content-length": "999" } })) });

describe("crawler detection and paths", () => {
  it("recognises preview and search crawlers but not browsers", () => {
    for (const ua of ["facebookexternalhit/1.1", "Twitterbot/1.0", "Slackbot-LinkExpanding 1.0", "WhatsApp/2.23", "Discordbot/2.0", "LinkedInBot/1.0", "Googlebot/2.1", "bingbot/2.0", "TelegramBot (like TwitterBot)"]) {
      expect(isCrawler(ua), ua).toBe(true);
    }
    expect(isCrawler(browser)).toBe(false);
    expect(isCrawler(undefined)).toBe(false);
  });
  it("understands post, old post and profile paths, and nothing else", () => {
    expect(parsePath(`/post/${ID}`)).toEqual({ kind: "post", id: ID });
    expect(parsePath(`/post-details/${ID}/`)).toEqual({ kind: "post", id: ID });
    expect(parsePath(`/profile/${ID}`)).toEqual({ kind: "profile", id: ID });
    for (const bad of ["/post/short", "/post/" + "z".repeat(24), "/login", "/post/" + ID + "/extra", "/"]) expect(parsePath(bad)).toBeNull();
  });
});

describe("injectMeta", () => {
  it("replaces only what is between the markers", () => {
    const out = injectMeta(INDEX_HTML, "<title>New</title>");
    expect(out).toContain("<title>New</title>");
    expect(out).not.toContain("Photo Booth - Share your moments");
    expect(out).toContain("<title>Default</title>");
    expect(out).toContain('<div id="root">');
  });
  it("returns the page unchanged when the markers are missing", () => {
    expect(injectMeta("<html></html>", "<title>x</title>")).toBe("<html></html>");
  });
});

describe("handleLinkPreview", () => {
  it("leaves a normal browser alone, and never calls the API", async () => {
    const ctx = context();
    const fetchImpl = vi.fn();
    const res = await handleLinkPreview(request(`/post/${ID}`, browser), ctx, { fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(ctx.next).toHaveBeenCalledTimes(1);
    expect(await res.text()).toBe(INDEX_HTML);
  });

  it("gives a crawler that post's own title, description, canonical and 1200x630 image", async () => {
    const ctx = context();
    const fetchImpl = vi.fn().mockResolvedValue(json(post));
    const res = await handleLinkPreview(request(`/post/${ID}`, bot), ctx, { fetchImpl, apiBase: "https://api.test/api" });
    const html = await res.text();

    expect(fetchImpl.mock.calls[0][0]).toBe(`https://api.test/api/posts/${ID}`);
    expect(html).toContain("<title>Ada: Sunset at the pier | Photo Booth</title>");
    expect(html).toContain('<meta name="description" content="Sunset at the pier" />');
    expect(html).toContain(`<link rel="canonical" href="${SITE}/post/${ID}" />`);
    expect(html).toContain("c_fill,w_1200,h_630");
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).not.toContain("Photo Booth - Share your moments");
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("content-length")).toBeNull();
  });

  it("uses the new address as canonical when the old /post-details link is shared", async () => {
    const res = await handleLinkPreview(request(`/post-details/${ID}`, bot), context(), { fetchImpl: vi.fn().mockResolvedValue(json(post)) });
    expect(await res.text()).toContain(`<link rel="canonical" href="${SITE}/post/${ID}" />`);
  });

  it("describes a profile from its bio", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json({ user: { _id: ID, name: "Ada", bio: "Photographer" }, posts: [], postsCount: 0 }));
    const res = await handleLinkPreview(request(`/profile/${ID}`, bot), context(), { fetchImpl, apiBase: "https://api.test/api" });
    const html = await res.text();
    expect(fetchImpl.mock.calls[0][0]).toBe(`https://api.test/api/posts/user/${ID}`);
    expect(html).toContain("<title>Ada | Photo Booth</title>");
    expect(html).toContain('<meta name="description" content="Photographer" />');
  });

  it("escapes everything, so a hostile caption or name cannot inject markup", async () => {
    const hostile = { ...post, caption: '"><script>alert(1)</script>', user: { _id: "u", name: "<img src=x onerror=alert(1)>" } };
    const res = await handleLinkPreview(request(`/post/${ID}`, bot), context(), { fetchImpl: vi.fn().mockResolvedValue(json(hostile)) });
    const html = await res.text();
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
  });

  it("falls back to the normal page, without an error, when the post is gone", async () => {
    const ctx = context();
    const res = await handleLinkPreview(request(`/post/${ID}`, bot), ctx, { fetchImpl: vi.fn().mockResolvedValue(json({ message: "Post not found" }, 404)) });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(INDEX_HTML);
    expect(ctx.next).toHaveBeenCalledTimes(1);
  });

  it("falls back when the API fails outright", async () => {
    const res = await handleLinkPreview(request(`/post/${ID}`, bot), context(), { fetchImpl: vi.fn().mockRejectedValue(new Error("offline")) });
    expect(await res.text()).toBe(INDEX_HTML);
  });

  it("gives up on a sleeping API after the timeout and serves the normal page", async () => {
    const hang = vi.fn((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))));
    const started = Date.now();
    const res = await handleLinkPreview(request(`/post/${ID}`, bot), context(), { fetchImpl: hang, timeoutMs: 30 });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(await res.text()).toBe(INDEX_HTML);
  });

  it("ignores paths that are not a post or profile", async () => {
    const fetchImpl = vi.fn();
    const ctx = context();
    await handleLinkPreview(request("/login", bot), ctx, { fetchImpl });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(ctx.next).toHaveBeenCalledTimes(1);
  });
});

describe("sitemap", () => {
  const parse = (xml) => new DOMParser().parseFromString(xml, "application/xml");

  it("is valid XML listing the static pages, each post and each author once", () => {
    const posts = [
      { _id: "p1", createdAt: "2026-01-02T00:00:00.000Z", updatedAt: "2026-01-03T00:00:00.000Z", user: { _id: "u1" } },
      { _id: "p2", createdAt: "2026-01-01T00:00:00.000Z", user: { _id: "u1" } },
    ];
    const doc = parse(buildSitemap({ siteUrl: SITE, posts }));
    expect(doc.querySelector("parsererror")).toBeNull();
    const locs = [...doc.querySelectorAll("loc")].map((n) => n.textContent);
    expect(locs).toEqual(expect.arrayContaining([`${SITE}/`, `${SITE}/login`, `${SITE}/register`, `${SITE}/post/p1`, `${SITE}/post/p2`, `${SITE}/profile/u1`]));
    expect(locs.filter((l) => l.endsWith("/profile/u1"))).toHaveLength(1);
    expect(locs.some((l) => l.includes("forgot") || l.includes("reset") || l.includes("notification"))).toBe(false);
    expect(doc.querySelector("urlset").namespaceURI).toBe("http://www.sitemaps.org/schemas/sitemap/0.9");
  });

  it("escapes URLs", () => {
    const xml = buildSitemap({ siteUrl: "https://x.test/?a=1&b=2", posts: [] });
    expect(parse(xml).querySelector("parsererror")).toBeNull();
    expect(xml).toContain("&amp;");
  });

  it("is served as XML with the latest posts, paging with the feed's cursor and stopping at the cap", async () => {
    const page = (start, count) =>
      Array.from({ length: count }, (_, i) => ({ _id: `p${start + i}`, createdAt: `2026-01-01T00:00:${String(59 - ((start + i) % 60)).padStart(2, "0")}.000Z`, user: { _id: "u" } }));
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json(page(0, 50)))
      .mockResolvedValueOnce(json(page(50, 50)))
      .mockResolvedValueOnce(json(page(100, 50)))
      .mockResolvedValueOnce(json(page(150, 50)))
      .mockResolvedValue(json(page(200, 50)));
    const res = await handleSitemap(request("/sitemap.xml", browser), { fetchImpl });
    const doc = parse(await res.text());

    expect(res.headers.get("content-type")).toContain("application/xml");
    expect(res.headers.get("cache-control")).toContain("max-age=3600");
    expect(fetchImpl).toHaveBeenCalledTimes(MAX_POSTS / 50);
    expect(fetchImpl.mock.calls[1][0]).toContain("before=");
    expect([...doc.querySelectorAll("loc")].filter((n) => n.textContent.includes("/post/"))).toHaveLength(MAX_POSTS);
  });

  it("still answers, with the static pages only, when the API is asleep or failing", async () => {
    for (const fetchImpl of [vi.fn().mockRejectedValue(new Error("offline")), vi.fn().mockResolvedValue(json({}, 503))]) {
      const res = await handleSitemap(request("/sitemap.xml", browser), { fetchImpl });
      const doc = parse(await res.text());
      expect(res.status).toBe(200);
      expect(doc.querySelector("parsererror")).toBeNull();
      expect([...doc.querySelectorAll("loc")]).toHaveLength(3);
      expect(res.headers.get("cache-control")).toContain("max-age=300");
    }
  });

  it("gives up on a hanging API after the timeout", async () => {
    const hang = vi.fn((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted")))));
    const res = await handleSitemap(request("/sitemap.xml", browser), { fetchImpl: hang, timeoutMs: 30 });
    expect([...parse(await res.text()).querySelectorAll("loc")]).toHaveLength(3);
  });
});
