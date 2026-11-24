import { Link } from "react-router-dom";
import { constuctImgUrl } from "../../../../helpers/constuctImgUrl";
import { formatDateTime } from "../../../../utils";
import { PROFILE_ROUTE } from "../../../../consts";
import PostDelete from "../../actions/PostDelete.jsx";
import { useAuth } from "../../../../hooks/useAuth.js";

const PostDetailsHeader = ({ _id, user, createdAt }) => {
  const { auth } = useAuth();
  const userImg = constuctImgUrl(user?.avatar);
  const postedTime = formatDateTime(createdAt);
  const isMe = user?._id === auth?.user?._id;

  return (
    <div className="flex items-center justify-between p-3 border-b">
      <Link to={`${PROFILE_ROUTE}/${user?._id}`}>
        <div className="flex items-center w-full">
          <div className="w-8 h-8 rounded-full overflow-hidden">
            <div className="w-full h-full rounded-full overflow-hidden bg-white">
              <img
                src={userImg}
                alt="User avatar"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
          <div className="ml-2">
            <div className="flex items-center">
              <span className="font-semibold text-sm">{user?.name}</span>
            </div>
            <div className="flex items-center">
              <span className="text-[10px] text-gray-600">{postedTime}</span>
            </div>
          </div>
          {isMe && (
            <div className="ml-2">
              <PostDelete postId={_id} />
            </div>
          )}
        </div>
      </Link>
    </div>
  );
};

export default PostDetailsHeader;
