import { Link } from "react-router-dom";
import { useUserPosts } from "../../queries/usePosts";
import { POST_DETAILS_ROUTE } from "../../consts";

const MAX = 6;

/** A small grid of the author's other posts, under the replies. Hidden when there are none. */
const MoreFromAuthor = ({ author, currentPostId }) => {
  const { data } = useUserPosts(author?._id);
  const others = (data?.posts ?? []).filter((post) => post._id !== currentPostId && post.image).slice(0, MAX);

  if (others.length === 0) return null;

  return (
    <section aria-label={`More from ${author.name}`} className="border-t border-line px-gutter py-5">
      <h2 className="mb-3 text-sm font-semibold text-muted">More from {author.name}</h2>
      <ul className="grid grid-cols-3 gap-1.5">
        {others.map((post) => (
          <li key={post._id}>
            <Link to={`${POST_DETAILS_ROUTE}/${post._id}`} viewTransition className="block overflow-hidden rounded-xl">
              <img
                src={post.image}
                alt={post.caption?.slice(0, 80) || `Photo by ${author.name}`}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default MoreFromAuthor;
