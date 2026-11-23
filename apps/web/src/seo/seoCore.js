// Pure functions for page metadata. No React, no browser APIs and no imports, so
// the same code runs in the app (the Seo component) and in the Netlify edge
// function that prepares link previews for crawlers.

export const SITE_NAME = "Photo Booth";
export const DEFAULT_TITLE = "Photo Booth - Share your moments";
export const DEFAULT_DESCRIPTION = "Photo Booth is a place to share photos, like and reply to friends. Log in, sign up or try the demo.";
export const DEFAULT_IMAGE_PATH = "/og-default.png";
export const SOCIAL_IMAGE = { width: 1200, height: 630 };

/** Collapse whitespace and cut at a word boundary, adding an ellipsis. */
export const truncate = (text, max) => {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")}…`;
};

/** "<page> | Photo Booth", except the home page which is the full default title. */
export const pageTitle = (title) => (title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE);

const TRANSFORM = `c_fill,w_${SOCIAL_IMAGE.width},h_${SOCIAL_IMAGE.height},q_auto,f_jpg`;

/**
 * Social card version of an image. Cloudinary images are requested at exactly
 * 1200x630 instead of the full-size original; anything else is used as it is.
 */
export const socialImage = (url) => {
  if (typeof url !== "string") return null;
  const match = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/.exec(url);
  if (!match) return url;
  // Leave alone a URL that already has a transformation segment (c_..., w_...)
  if (/^[a-z]{1,3}_[^/]*\//.test(match[2]) && !/^v\d+\//.test(match[2])) return url;
  return `${match[1]}${TRANSFORM}/${match[2]}`;
};

const absolute = (siteUrl, value) => (/^https?:\/\//i.test(value) ? value : `${siteUrl}${value.startsWith("/") ? "" : "/"}${value}`);

/**
 * Everything a page declares in <head>.
 *
 * @param {Object} page
 * @param {string} page.siteUrl - Site origin without a trailing slash
 * @param {string} [page.path] - Path of this page, for the canonical URL
 * @param {string} [page.title] - Page name (omit for the home page)
 * @param {string} [page.description]
 * @param {string} [page.image] - Absolute image URL; Cloudinary images are resized for cards
 * @param {string} [page.imageAlt]
 * @param {"website" | "article" | "profile"} [page.type]
 * @param {boolean} [page.noindex] - Private or utility page: no canonical, robots noindex
 */
export const buildMeta = ({ siteUrl, path = "/", title, description = DEFAULT_DESCRIPTION, image, imageAlt, type = "website", noindex = false }) => {
  const fullTitle = pageTitle(title);
  const url = absolute(siteUrl, path);
  const cardImage = absolute(siteUrl, socialImage(image) || DEFAULT_IMAGE_PATH);
  const desc = truncate(description, 160) || DEFAULT_DESCRIPTION;
  const alt = imageAlt || (image ? fullTitle : "Photo Booth: share your moments");

  return {
    title: fullTitle,
    description: desc,
    canonical: noindex ? null : url,
    robots: noindex ? "noindex, nofollow" : null,
    og: [
      ["og:site_name", SITE_NAME],
      ["og:type", type],
      ["og:title", fullTitle],
      ["og:description", desc],
      ["og:url", url],
      ["og:image", cardImage],
      ["og:image:width", String(SOCIAL_IMAGE.width)],
      ["og:image:height", String(SOCIAL_IMAGE.height)],
      ["og:image:alt", alt],
    ],
    twitter: [
      ["twitter:card", "summary_large_image"],
      ["twitter:title", fullTitle],
      ["twitter:description", desc],
      ["twitter:image", cardImage],
      ["twitter:image:alt", alt],
    ],
  };
};

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

/** The same tags as HTML text, for the edge function. Every value is escaped. */
export const renderMetaHtml = (meta) =>
  [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    meta.canonical ? `<link rel="canonical" href="${escapeHtml(meta.canonical)}" />` : "",
    meta.robots ? `<meta name="robots" content="${escapeHtml(meta.robots)}" />` : "",
    ...meta.og.map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`),
    ...meta.twitter.map(([name, content]) => `<meta name="${name}" content="${escapeHtml(content)}" />`),
  ]
    .filter(Boolean)
    .join("\n    ");

/** Serialise JSON-LD for a <script> tag; "<" is escaped so content can never close the tag. */
export const jsonLdString = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

export const websiteJsonLd = (siteUrl) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${siteUrl}/`,
  description: DEFAULT_DESCRIPTION,
});

/** Structured data for a post page. Everything in it is also visible on the page. */
export const postJsonLd = ({ siteUrl, post }) => {
  const url = `${siteUrl}/post/${post._id}`;
  const name = post.user?.name ?? "A Photo Booth user";
  return {
    "@context": "https://schema.org",
    "@type": "SocialMediaPosting",
    "@id": url,
    url,
    headline: truncate(post.caption, 110) || `Photo by ${name}`,
    ...(post.caption ? { articleBody: post.caption } : {}),
    author: { "@type": "Person", name, url: `${siteUrl}/profile/${post.user?._id}` },
    datePublished: post.createdAt,
    dateModified: post.updatedAt ?? post.createdAt,
    image: [post.image],
    interactionStatistic: [
      { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: post.likesCount ?? 0 },
      { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: post.commentsCount ?? 0 },
    ],
  };
};

/** Meta for a post, shared by the app and the edge function. */
export const postMeta = ({ siteUrl, post }) => {
  const name = post.user?.name ?? "Someone";
  const caption = truncate(post.caption, 60);
  return buildMeta({
    siteUrl,
    path: `/post/${post._id}`,
    title: caption ? `${name}: ${caption}` : `Photo by ${name}`,
    description: post.caption ? truncate(post.caption, 155) : `${name} shared a photo on Photo Booth.`,
    image: post.image,
    imageAlt: post.caption ? truncate(post.caption, 100) : `Photo by ${name}`,
    type: "article",
  });
};

/** Meta for a profile, shared by the app and the edge function. */
export const profileMeta = ({ siteUrl, user, postsCount = 0 }) =>
  buildMeta({
    siteUrl,
    path: `/profile/${user._id}`,
    title: user.name,
    description: user.bio ? truncate(user.bio, 155) : `${user.name} on Photo Booth: ${postsCount} ${postsCount === 1 ? "post" : "posts"}.`,
    image: user.avatar || undefined,
    type: "profile",
  });
