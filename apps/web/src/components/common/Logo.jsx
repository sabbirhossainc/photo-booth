import markUrl from "../../assets/logo.svg";

/**
 * Brand logo: the gradient camera mark (readable on light and dark) with an
 * optional wordmark that follows the theme's text colour. `stacked` puts the
 * name under the mark instead of beside it.
 */
const Logo = ({ withWordmark = false, stacked = false, className = "h-7", decorative = false }) => (
  <span className={`inline-flex items-center text-fg ${stacked ? "flex-col gap-2" : "gap-2"}`}>
    <img src={markUrl} alt={decorative || withWordmark ? "" : "Photo Booth"} className={`${className} w-auto`} />
    {withWordmark && <span className="text-lg font-bold tracking-tight">Photo Booth</span>}
  </span>
);

export default Logo;
