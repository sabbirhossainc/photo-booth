import { useRef } from "react";
import { actions } from "../../actions/index";
import { useAuth, useAxios, useDialog, useProfile } from "../../hooks";
import { CHANGE_USER_AVATAR } from "../../consts";
import { saveToLocalStorage } from "../../helpers/localStorage";
import { constuctImgUrl } from "../../helpers/constuctImgUrl";
import ToastDialog from "../modals/ToastDialog";

const ProfileEditHeader = () => {
  const { state, dispatch } = useProfile();
  const { auth, setAuth } = useAuth();
  const avatarURL = constuctImgUrl(auth?.user?.avatar);

  const { api } = useAxios();
  const fileUploaderRef = useRef(null);

  const { email, name } = auth?.user || {};

  const handleUploadImage = (event) => {
    event.preventDefault();

    fileUploaderRef.current.addEventListener("change", updateProfileImage);
    fileUploaderRef.current.click();
  };

  const updateProfileImage = async () => {
    dispatch({ type: actions.profile.DATA_FETCHING });
    try {
      const formData = new FormData();
      for (const file of fileUploaderRef.current.files) {
        formData.append("avatar", file);
      }

      const response = await api.patch(CHANGE_USER_AVATAR, formData);
      if (response.status === 200) {
        const { user, message } = response.data || {};
        dispatch({
          type: actions.profile.IMAGE_UPDATED,
          data: user,
          success: message || "Avavatar Changed",
        });
        setAuth((prev) => {
          const updateAuth = { ...prev, user: user };
          saveToLocalStorage("auth:cred", updateAuth);
          return updateAuth;
        });
      }
    } catch ({ response }) {
      dispatch({
        type: actions.profile.DATA_FETCH_ERROR,
        error: response?.data?.message,
      });
    }
  };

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

  return (
    <div className="relative bg-white rounded-lg p-6 mb-6">
      {" "}
      <div className="flex items-center">
        <div className="w-16 h-16 rounded-full overflow-hidden mr-4">
          <img
            src={avatarURL}
            alt={name}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h2 className="font-semibold text-base">{name}</h2>
          <p className="text-gray-500">{email}</p>
        </div>
        <button
          className="ml-auto bg-blue-500 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-600 transition"
          onClick={handleUploadImage}
        >
          Change photo
        </button>
        <input id="file" type="file" ref={fileUploaderRef} hidden />
      </div>
    </div>
  );
};

export default ProfileEditHeader;
