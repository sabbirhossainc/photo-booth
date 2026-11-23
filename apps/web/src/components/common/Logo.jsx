import markUrl from "../../assets/logo.svg";

/**
 * Brand logo: the gradient camera mark (readable on light and dark) with an
 * optional wordmark that follows the theme's text colour.
 */
const Logo = ({ withWordmark = false, className = "h-7", decorative = false }) => (
  <span className="inline-flex items-center gap-2 text-fg">
    <img src={markUrl} alt={decorative || withWordmark ? "" : "Photo Booth"} className={`${className} w-auto`} />
    {withWordmark && <span className="text-lg font-bold tracking-tight">Photo Booth</span>}
  </span>
);

export default Logo;
