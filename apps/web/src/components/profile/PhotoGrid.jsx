import { Link } from "react-router-dom";
import { POST_DETAILS_ROUTE } from "../../consts";

/** Square thumbnails of a person's posts, each opening the post. */
const PhotoGrid = ({ posts, name }) => {
  if (posts.length === 0) {
    return <p className="px-4 py-12 text-center text-sm text-muted">No posts yet.</p>;
  }

  return (
    <ul aria-label={`Posts by ${name}`} className="grid grid-cols-3 gap-1 px-1 pb-4 md:gap-1.5 md:px-2">
      {posts.map((post) => (
        <li key={post._id}>
          <Link to={`${POST_DETAILS_ROUTE}/${post._id}`} viewTransition className="group block overflow-hidden rounded-lg md:rounded-xl">
            <img
              src={post.image}
              alt={post.caption?.slice(0, 80) || `Photo by ${name}`}
              loading="lazy"
              decoding="async"
              className="aspect-square w-full bg-surface-2 object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
};

export default PhotoGrid;
