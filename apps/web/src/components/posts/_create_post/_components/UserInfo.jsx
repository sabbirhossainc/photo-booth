import { constuctImgUrl } from "../../../../helpers/constuctImgUrl";
import { useAuth } from "../../../../hooks";

const UserInfo = () => {
  const {auth} = useAuth()
  const avatarURL = constuctImgUrl(auth?.user?.avatar);

  return (
    <div className="flex items-center p-4 border-b">
      <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-300">
        <img
          src={avatarURL}
          alt="User avatar"
          className="w-full h-full object-cover"
        />
      </div>
      <span className="ml-3 font-semibold text-sm">{auth?.user?.name}</span>
    </div>
  );
};

export default UserInfo;
