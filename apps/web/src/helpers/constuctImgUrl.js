import FallbackUserIcon from "../assets/articles/author-1.svg";

/**
 * Resolve a stored image value to something an <img> can load.
 * Images are stored as absolute Cloudinary URLs and are returned unchanged;
 * anything else (empty, missing) falls back to the default avatar.
 */
export const constuctImgUrl = (img) => {
  if (typeof img === "string" && /^https?:\/\//i.test(img.trim())) {
    return img.trim();
  }
  return FallbackUserIcon;
};
