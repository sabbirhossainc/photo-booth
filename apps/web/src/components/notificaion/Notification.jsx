import { Link } from "react-router-dom";
import { useAuth } from "../../hooks";
import { POST_DETAILS_ROUTE } from "../../consts";
import { constuctImgUrl } from "../../helpers/constuctImgUrl";

const Notification = ({ data }) => {
  const { auth } = useAuth();
  const { type, fromUser, createdAt, postId } = data;
  const avatarURL = constuctImgUrl(auth?.user?.avatar);

  const actionText =
    type === "like" ? "liked your post." : "commented on your post.";

  const formattedTime = new Date(createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const fromUserImg = constuctImgUrl(fromUser.avatar);

  return (
    <Link
      to={`${POST_DETAILS_ROUTE}/${postId}`}
      className="notification-item flex items-center p-4 border-b border-gray-100 hover:bg-gray-50"
    >
      <div className="relative">
        <div className="w-11 h-11 rounded-full overflow-hidden mr-3">
          <img
            src={fromUserImg}
            alt="User avatar"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
      <div className="flex-1 mr-3">
        <p className="text-sm">
          <span className="font-semibold">{fromUser.name}</span> {actionText}
        </p>
        <p className="text-xs text-gray-500 mt-1">{formattedTime}</p>
      </div>
      <div className="w-11 h-11 rounded overflow-hidden">
        <img src={avatarURL} alt="Post thumbnail" className="post-thumbnail" />
      </div>
    </Link>
  );
};

export default Notification;
