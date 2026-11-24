import Comment from "./_components/Comment";
import Caption from "../_components/Caption";
import ShareAction from "../actions/ShareAction";
import PostActions from "../_components/PostActions";
import PostDetailsAddComment from "./_components/PostDetailsAddComment";
import PostDetailsHeader from "./_components/PostDetailsHeader";
import Like from "../_components/Like";
import { usePost } from "../../../hooks";
import { formatRelativeTime } from "../../../utils";

const RightSide = () => {
  const { state } = usePost();
  const {
    _id,
    user,
    caption,
    likes,
    likesCount,
    comments,
    commentsCount,
    createdAt,
    updatedAt,
  } = state?.post || {}; 

  const postTime = formatRelativeTime(updatedAt);

  return (
    <div className="w-full md:w-1/2 flex flex-col">
      <PostDetailsHeader _id={_id} user={user} createdAt={createdAt} />

      <div className="p-3">
        <Caption caption={caption} />
      </div>

      <div className="comments-section flex-grow p-3 border-b">
        <h3 className="font-bold pb-4">Comments ({commentsCount})</h3>
        {comments?.map((comment) => (
          <Comment comment={comment} key={comment._id} />
        ))}
      </div>

      <div className="p-3 border-b">
        <div className="flex justify-between mb-2">
          <PostActions _id={_id}>
            <ShareAction _id={_id} />
          </PostActions>
        </div>

        <div className="mb-1 inline-flex items-center gap-1">
          <div className="h-6 flex -space-x-2">
            {likes?.map((like) => (
              <Like like={like} key={like._id} />
            ))}
          </div>
          <p className="text-sm font-semibold">{likesCount} likes</p>
        </div>

        <div className="mb-2">
          <p className="text-xs text-gray-500">{postTime}</p>
        </div>
      </div>

      <PostDetailsAddComment _id={_id} />
    </div>
  );
};

export default RightSide;
