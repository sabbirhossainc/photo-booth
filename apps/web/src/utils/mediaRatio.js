const DEFAULT_RATIO = 4 / 5; // older posts have no stored size
const MIN_RATIO = 4 / 5; // never taller than 1.25 times the width (cropped, not stretched)
const MAX_RATIO = 1.91; // never wider than the usual landscape limit

/** Box shape (width / height) for a post image: its own shape, kept within sensible limits. */
export const mediaRatio = (post) => {
  const { width, height } = post ?? {};
  if (!(width > 0) || !(height > 0)) return DEFAULT_RATIO;
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, width / height));
};
