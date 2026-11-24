import { Link } from "react-router-dom";
import { PROFILE_ROUTE } from "../../../consts";
import { constuctImgUrl } from "../../../helpers/constuctImgUrl";
import { formatRelativeTime } from "../../../utils";

const PostHeader = ({ user, updatedAt }) => {
  const userImg = constuctImgUrl(user?.avatar);
  const postTime = formatRelativeTime(updatedAt);

  return (
    <div className="flex items-center p-3">
      <Link
        to={`${PROFILE_ROUTE}/${user?._id}`}
        className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-white text-xs"
      >
        <img src={userImg} className="w-full h-full object-cover" />
      </Link>
      <div className="ml-2">
        <Link
          to={`${PROFILE_ROUTE}/${user?._id}`}
          className="font-semibold text-sm"
        >
          {user?.name}
        </Link>
        <span className="text-gray-500 text-xs"> • {postTime}</span>
      </div>
    </div>
  );
};

export default PostHeader;
