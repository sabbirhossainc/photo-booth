import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAxios, usePost } from "../../../hooks";
import { POST_DETAILS_ROUTE } from "../../../consts";
import fetchUserPosts from "../../../utils/fetcher/fetchUserPosts";

const MAX_MORE_POSTS = 6;

const MorePostsSection = () => {
  const { state } = usePost();
  const { api } = useAxios();
  const { user, userId, _id: currentId } = state?.post || {};
  const authorId = userId || user?._id;
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    if (!authorId) return undefined;
    let cancelled = false;

    fetchUserPosts(api, authorId)
      .then((all) => {
        if (!cancelled) {
          setPosts(all.filter((p) => p._id !== currentId).slice(0, MAX_MORE_POSTS));
        }
      })
      .catch(() => {
        if (!cancelled) setPosts([]);
      });

    return () => {
      cancelled = true;
    };
  }, [api, authorId, currentId]);

  // Nothing else to show: the section is simply left out
  if (posts.length === 0) return null;

  return (
    <div className="mb-8 mx-auto max-w-5xl">
      <h2 className="text-sm text-gray-500 font-normal mb-4">
        More posts from{" "}
        <span className="font-semibold text-black">{user?.name}</span>
      </h2>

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
    </div>
  );
};

export default MorePostsSection;
