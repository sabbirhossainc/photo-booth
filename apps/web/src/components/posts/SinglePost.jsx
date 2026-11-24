import PostActions from "./_components/PostActions";
import PostHeader from "./_components/PostHeader";
import AddComment from "./_components/AddComment";
import ShareAction from "./actions/ShareAction";
import PostImage from "./_components/PostImage";
import Caption from "./_components/Caption";
import Like from "./_components/Like";
import { POST_DETAILS_ROUTE } from "../../consts";
import { useNavigate } from "react-router-dom";

const SinglePost = ({ post }) => {
  const navigate = useNavigate();
  const {
    _id,
    user,
    image,
    caption,
    likes,
    likesCount,
    commentsCount,
    updatedAt,
  } = post || {};

  return (
    <article className="border-b pb-4 mb-4 max-w-[560px] mx-auto border rounded-md">
      <PostHeader user={user} updatedAt={updatedAt} />

      <PostImage image={image} _id={_id} />

      <div className="flex justify-between p-3">
        <PostActions _id={_id} />
        <ShareAction _id={_id} />
      </div>

      <div className="px-3">
        <div className="flex items-center">
          <div className="h-6 flex -space-x-2">
            {likes?.map((like) => (
              <Like like={like} key={like._id} />
            ))}
          </div>
          <p className="text-sm ml-2">
            <span className="font-semibold">{likesCount} likes</span>
          </p>
        </div>
      </div>

      <div className="px-3 mt-2">
        <Caption caption={caption} />
      </div>

      <div className="px-3 mt-1">
        <button
          className="text-gray-500 text-sm cursor-pointer"
          onClick={() => navigate(`${POST_DETAILS_ROUTE}/${_id}`)}
        >
          View all {commentsCount} comments
        </button>
      </div>

      <AddComment _id={_id}/>
    </article>
  );
};

export default SinglePost;
