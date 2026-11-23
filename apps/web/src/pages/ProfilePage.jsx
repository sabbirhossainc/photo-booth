import { useEffect } from "react";
import { useAxios, useDialog, useProfile } from "../hooks";
import ProfileHeader from "../components/profile/ProfileHeader";
import PhotoGrid from "../components/profile/PhotoGrid";
import fetchProfileDetails from "../utils/fetcher/fetchProfileDetails";
import fetchProfilePosts from "../utils/fetcher/fetchProfilePosts";
import { useParams } from "react-router-dom";
import Loading from "../components/common/Loading";
import ToastDialog from "../components/modals/ToastDialog";

const ProfilePage = () => {
  const { state, dispatch } = useProfile();
  const { id } = useParams();
  const { api } = useAxios();

  useEffect(() => {
    fetchProfileDetails(api, dispatch, id);
    fetchProfilePosts(api, dispatch, id);
  }, [api, dispatch, id]);

  useDialog({
    trigger: state?.error,
    destination: null,
    jsx: <ToastDialog message={state?.error} type="error" />,
  });

  useDialog({
    trigger: state?.success,
    destination: null,
    jsx: <ToastDialog message={state?.success} type="success" />,
  });

  if (state?.loading) {
    return <Loading text={"Fetching your Profile data..."} />;
  }

  return (
    <div className="profile-container">
      <ProfileHeader />

      <section>
        <h3 className="font-semibold text-lg mb-4">Posts</h3>
        <PhotoGrid />
      </section>
    </div>
  );
};

export default ProfilePage;
