import FallbackUserIcon from "../assets/articles/author-1.svg";

export const constuctImgUrl = (img) => {
  if (!img || typeof img !== 'string' || img.trim() === '') {
    return FallbackUserIcon;
  }

  const imageOrigin = new URL(import.meta.env.VITE_SERVER_BASE_URL).origin;
  return `${imageOrigin}/${img}`;
};
