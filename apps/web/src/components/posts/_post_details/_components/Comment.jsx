import { Link } from "react-router-dom";
import { constuctImgUrl } from "../../../../helpers/constuctImgUrl";
import { formatRelativeTime } from "../../../../utils";
import { PROFILE_ROUTE } from "../../../../consts";
import CommentDelete from "../../actions/CommentDelete.jsx";
import { useAuth } from "../../../../hooks/useAuth.js";

const Comment = ({ comment }) => {
  const { auth } = useAuth();
  const { _id, postId, user, text, createdAt } = comment || {};
  const userImg = constuctImgUrl(user?.avatar);
  const commemtTime = formatRelativeTime(createdAt);

  const isMe = user?._id === auth?.user?._id;

  return (
    <div className="flex mb-4">
      <Link
        to={`${PROFILE_ROUTE}/${user?._id}`}
        className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-r mr-2"
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-white p-[1px] mr-2">
          <img
            src={userImg}
            alt={user?.name}
            className="w-full h-full object-cover rounded-full"
          />
        </div>
      </Link>
      <div className="flex-1">
        <div className="flex items-center gap-x-1">
          <Link to={`${PROFILE_ROUTE}/${user?._id}`}>
            <span className="font-semibold text-sm">{user?.name}</span>
          </Link>

          <span className="text-xs text-gray-500 ml-2">{commemtTime}</span>
          {isMe && <CommentDelete _id={_id} postId={postId} />}
        </div>
        <p className="text-sm mt-2 text-gray-800">{text}</p>
      </div>
    </div>
  );
};

export default Comment;
