import { constuctImgUrl } from "../../helpers/constuctImgUrl";
import { useProfile } from "../../hooks";
import ProfileInfo from "./ProfileInfo";

const ProfileHeader = () => {
  const { state } = useProfile();
  const avatarURL = constuctImgUrl(state?.user?.avatar);

  return (
    <div className="flex flex-col md:flex-row mb-10">
      <div className="flex justify-items-end md:justify-start md:w-1/3 mb-6 md:mb-0 relative">
        <div className="w-24 h-24 md:w-36 md:h-36 rounded-full overflow-hidden border border-gray-300 mx-auto">
          <img
            src={avatarURL}
            alt="Profile picture"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <ProfileInfo />
    </div>
  );
};

export default ProfileHeader;
