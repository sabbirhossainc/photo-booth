import { constuctImgUrl } from "../../helpers/constuctImgUrl";

const SIZES = { xs: "h-6 w-6", sm: "h-8 w-8", md: "h-10 w-10", lg: "h-20 w-20" };

/** Round profile picture. Decorative by default because the name is always shown next to it. */
const Avatar = ({ user, size = "md", alt = "", className = "" }) => (
  <img
    src={constuctImgUrl(user?.avatar)}
    alt={alt}
    width={40}
    height={40}
    loading="lazy"
    decoding="async"
    className={`${SIZES[size]} shrink-0 rounded-full bg-surface-2 object-cover ${className}`}
  />
);

export default Avatar;
