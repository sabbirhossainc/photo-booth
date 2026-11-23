import { Link } from "react-router-dom";
import { useProfile } from "../../hooks";
import { POST_DETAILS_ROUTE } from "../../consts";

const PhotoGrid = () => {
  const { state } = useProfile();
  const posts = state?.posts ?? [];

  if (state?.postsLoaded && posts.length === 0) {
    return <p className="text-sm text-gray-500">No posts yet.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-1">
      {posts.map((post) => (
        <Link key={post._id} to={`${POST_DETAILS_ROUTE}/${post._id}`}>
          <div className="relative">
            <img
              src={post.image}
              alt={post.caption || "Post"}
              loading="lazy"
              className="w-full grid-image"
            />
          </div>
        </Link>
      ))}
    </div>
  );
};

export default PhotoGrid;
