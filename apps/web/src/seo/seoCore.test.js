import { describe, expect, it } from "vitest";
import {
  buildMeta,
  escapeHtml,
  jsonLdString,
  pageTitle,
  postJsonLd,
  postMeta,
  profileMeta,
  renderMetaHtml,
  socialImage,
  truncate,
  websiteJsonLd,
} from "./seoCore";

const SITE = "https://photobooth-hub.netlify.app";

describe("titles", () => {
  it("uses 'Page | Photo Booth', and the full default for the home page", () => {
    expect(pageTitle("Notifications")).toBe("Notifications | Photo Booth");
    expect(pageTitle()).toBe("Photo Booth - Share your moments");
  });
});

describe("truncate", () => {
  it("leaves short text alone and collapses whitespace", () => {
    expect(truncate("  hello \n  world ", 50)).toBe("hello world");
  });
  it("cuts long text at a word and adds an ellipsis, within the limit", () => {
    const out = truncate("the quick brown fox jumps over the lazy dog again and again", 30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });
  it("copes with nothing", () => {
    expect(truncate(undefined, 10)).toBe("");
  });
});

describe("socialImage", () => {
  it("asks Cloudinary for a 1200x630 version, not the original", () => {
    expect(socialImage("https://res.cloudinary.com/demo/image/upload/v1/photobooth/prod/posts/a.jpg")).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_fill,w_1200,h_630,q_auto,f_jpg/v1/photobooth/prod/posts/a.jpg"
    );
  });
  it("does not add a second transformation", () => {
    const already = "https://res.cloudinary.com/demo/image/upload/c_fill,w_400/v1/a.jpg";
    expect(socialImage(already)).toBe(already);
  });
  it("leaves other hosts alone and survives junk", () => {
    expect(socialImage("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
    expect(socialImage(undefined)).toBeNull();
  });
});

describe("buildMeta", () => {
  it("declares Open Graph and Twitter card tags with absolute URLs and the card size", () => {
    const meta = buildMeta({ siteUrl: SITE, path: "/", description: "Hello" });
    const og = Object.fromEntries(meta.og);
    expect(og["og:url"]).toBe(`${SITE}/`);
    expect(og["og:image"]).toBe(`${SITE}/og-default.png`);
    expect(og["og:image:width"]).toBe("1200");
    expect(og["og:image:height"]).toBe("630");
    expect(og["og:site_name"]).toBe("Photo Booth");
    expect(Object.fromEntries(meta.twitter)["twitter:card"]).toBe("summary_large_image");
    expect(meta.canonical).toBe(`${SITE}/`);
    expect(meta.robots).toBeNull();
  });

  it("private pages have noindex and no canonical", () => {
    const meta = buildMeta({ siteUrl: SITE, path: "/notification", title: "Notifications", noindex: true });
    expect(meta.robots).toBe("noindex, nofollow");
    expect(meta.canonical).toBeNull();
  });

  it("keeps the description to about 160 characters", () => {
    expect(buildMeta({ siteUrl: SITE, description: "word ".repeat(100) }).description.length).toBeLessThanOrEqual(160);
  });
});

const post = {
  _id: "p1",
  caption: "Sunset at the pier, the best light of the whole summer, with the boats coming in slowly",
  image: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
  createdAt: "2026-01-01T10:00:00.000Z",
  user: { _id: "u1", name: "Ada" },
  likesCount: 3,
  commentsCount: 2,
};

describe("postMeta", () => {
  it("names the author and the start of the caption in the title, and trims the caption for the description", () => {
    const meta = postMeta({ siteUrl: SITE, post });
    expect(meta.title).toMatch(/^Ada: Sunset at the pier/);
    expect(meta.title.endsWith("| Photo Booth")).toBe(true);
    expect(meta.description.length).toBeLessThanOrEqual(155);
    expect(meta.description.startsWith("Sunset at the pier")).toBe(true);
    expect(meta.canonical).toBe(`${SITE}/post/p1`);
    expect(Object.fromEntries(meta.og)["og:image"]).toContain("c_fill,w_1200,h_630");
    expect(Object.fromEntries(meta.og)["og:type"]).toBe("article");
  });

  it("copes with a post that has no caption", () => {
    const meta = postMeta({ siteUrl: SITE, post: { ...post, caption: "" } });
    expect(meta.title).toBe("Photo by Ada | Photo Booth");
    expect(meta.description).toBe("Ada shared a photo on Photo Booth.");
  });
});

describe("profileMeta", () => {
  it("uses the bio, or a count of posts when there is none", () => {
    expect(profileMeta({ siteUrl: SITE, user: { _id: "u1", name: "Ada", bio: "Photographer" } }).description).toBe("Photographer");
    expect(profileMeta({ siteUrl: SITE, user: { _id: "u1", name: "Ada" }, postsCount: 1 }).description).toBe("Ada on Photo Booth: 1 post.");
  });
});

describe("structured data", () => {
  it("describes the website", () => {
    expect(websiteJsonLd(SITE)).toMatchObject({ "@type": "WebSite", name: "Photo Booth", url: `${SITE}/` });
  });
  it("describes a post with its author, date and image, matching what the page shows", () => {
    const data = postJsonLd({ siteUrl: SITE, post });
    expect(data["@type"]).toBe("SocialMediaPosting");
    expect(data.author).toMatchObject({ "@type": "Person", name: "Ada", url: `${SITE}/profile/u1` });
    expect(data.datePublished).toBe(post.createdAt);
    expect(data.image).toEqual([post.image]);
    expect(data.articleBody).toBe(post.caption);
    expect(data.interactionStatistic.map((s) => s.userInteractionCount)).toEqual([3, 2]);
  });
  it("can never close the script tag it is placed in", () => {
    const text = jsonLdString({ caption: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("</script>");
    expect(JSON.parse(text).caption).toBe("</script><script>alert(1)</script>");
  });
});

describe("renderMetaHtml", () => {
  it("escapes every value so a caption cannot inject markup", () => {
    const meta = postMeta({ siteUrl: SITE, post: { ...post, caption: '"><script>alert(1)</script>', user: { _id: "u", name: "<b>Eve</b>" } } });
    const html = renderMetaHtml(meta);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain('<meta property="og:title"');
    expect(html).toContain('<link rel="canonical"');
  });
  it("escapes the basics", () => {
    expect(escapeHtml(`a&b<c>"d"'e'`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;&#39;e&#39;");
  });
});
