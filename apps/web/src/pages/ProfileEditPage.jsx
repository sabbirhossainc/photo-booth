import { useNavigate } from "react-router-dom";
import AvatarEditor from "../components/profile/AvatarEditor";
import ProfileForm from "../components/profile/ProfileForm";
import PasswordForm from "../components/profile/PasswordForm";
import { BackIcon } from "../components/ui/icons";
import { useAuth } from "../hooks/useAuth";
import Seo from "../seo/Seo";
import { PROFILE_ROUTE } from "../consts";

const ProfileEditPage = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const back = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(`${PROFILE_ROUTE}/${auth?.user?._id}`);
  };

  return (
    <div className="column md:py-4">
      <Seo title="Edit profile" noindex />
      <div className="column-card pb-8">
        <div className="flex h-12 items-center gap-1 border-b border-line px-2.5">
          <button type="button" onClick={back} className="tap press" aria-label="Back">
            <BackIcon />
          </button>
          <h1 className="text-base font-bold">Edit profile</h1>
        </div>

        <div className="flex flex-col gap-8 px-gutter pt-6">
          <AvatarEditor />
          <ProfileForm />
          <section aria-labelledby="password-heading" className="border-t border-line pt-6">
            <h2 id="password-heading" className="mb-4 text-lg font-bold">
              Change password
            </h2>
            <PasswordForm />
          </section>
        </div>
      </div>
    </div>
  );
};

export default ProfileEditPage;
