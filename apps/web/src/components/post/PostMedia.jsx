import { useState } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import { POST_DETAILS_ROUTE } from "../../consts";
import { mediaRatio } from "../../utils/mediaRatio";

const alt = (post) => {
  const caption = post?.caption?.trim();
  if (caption) return caption.length > 120 ? `${caption.slice(0, 117)}...` : caption;
  return `Photo by ${post?.user?.name ?? "a user"}`;
};

/**
 * The post's picture. Its space is reserved from the stored size so nothing
 * jumps when it loads, it fades in, and in the feed it links to the post.
 * When the link is being followed, this image gets the shared view-transition
 * name so it travels to the post page.
 *
 * @param {Object} props
 * @param {Object} props.post
 * @param {boolean} [props.link] - Wrap in a link to the post page (feed and grids)
 * @param {boolean} [props.priority] - Load immediately (first image on the page)
 * @param {boolean} [props.transitionName] - Always carry the name (the post page's own image)
 */
const PostMedia = ({ post, link = false, priority = false, transitionName = false }) => {
  const [loaded, setLoaded] = useState(false);
  const to = `${POST_DETAILS_ROUTE}/${post._id}`;
  const transitioning = useViewTransitionState(to);

  const image = (
    <div
      className="relative overflow-hidden rounded-2xl bg-surface-2"
      style={{
        aspectRatio: mediaRatio(post),
        viewTransitionName: transitionName || transitioning ? "post-image" : undefined,
      }}
    >
      <img
        src={post.image}
        alt={alt(post)}
        width={post.width}
        height={post.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        onLoad={() => setLoaded(true)}
        ref={(node) => {
          if (node?.complete && node.naturalWidth > 0) setLoaded(true); // cached images may load before React attaches onLoad
        }}
        data-loaded={loaded}
        className="img-fade absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );

  return link ? (
    <Link to={to} viewTransition className="block" aria-label={`Open post: ${alt(post)}`}>
      {image}
    </Link>
  ) : (
    image
  );
};

export default PostMedia;
