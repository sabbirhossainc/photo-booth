// Neutral, generic placeholders. No third-party brand or real-person imagery.

// Fallback avatar: a plain grey user silhouette, inlined as an SVG data URI.
const AVATAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  '<rect width="64" height="64" fill="#dbdbdb"/>' +
  '<circle cx="32" cy="25" r="11" fill="#fafafa"/>' +
  '<path d="M10 64c0-13 9.8-22 22-22s22 9 22 22z" fill="#fafafa"/>' +
  "</svg>";

export const FALLBACK_AVATAR = `data:image/svg+xml;utf8,${encodeURIComponent(AVATAR_SVG)}`;
