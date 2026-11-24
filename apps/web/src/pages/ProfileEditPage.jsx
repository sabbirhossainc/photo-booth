import Field from "../components/common/Field";

import { Link } from "react-router-dom";
import { actions } from "../actions";
import { useForm } from "react-hook-form";
import { useAuth, useAxios, useDialog, useProfile } from "../hooks";
import { CURRENT_USER_ENDPOINT } from "../consts";
import { saveToLocalStorage } from "../helpers/localStorage";
import { ArrowIcon } from "../utils/svgs";
import PasswordReset from "../components/profile/PasswordReset";
import ProfileEditHeader from "../components/profile/ProfileEditHeader";
import Loading from "../components/common/Loading";
import ToastDialog from "../components/modals/ToastDialog";

const ProfileEditPage = () => {
  const { state, dispatch } = useProfile();
  const { auth, setAuth } = useAuth();
  const { api } = useAxios();

  const { bio, website, gender } = auth?.user || {};

  const {
    register,
    watch,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { website, bio, gender } });

  const bioWatch = watch("bio");

  const handleEdit = async (formData) => {
    dispatch({ type: actions.profile.DATA_FETCHING });

    try {
      const response = await api.patch(CURRENT_USER_ENDPOINT, formData);

      if (response.status === 200) {
        dispatch({
          type: actions.profile.DATA_FETCHED,
          data: response.data,
          success: response?.data?.message || 'Profile edit Successful',
        });
        setAuth((prev) => {
          const updatedAuth = { ...prev, user: response.data };
          saveToLocalStorage("auth:cred", updatedAuth);
          return updatedAuth;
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

  if (state?.loading) {
    return <Loading text={"Fetching your Profile data..."} />;
  }

  return (
    <div className="edit-container">
      <h1 className="text-2xl font-bold mb-8">Edit profile</h1>

      <ProfileEditHeader />

      <form onSubmit={handleSubmit(handleEdit)}>
        <FieldWrapper>
          <Field className="block mb-2 font-medium" label="Website">
            <input
              {...register("website")}
              id="website"
              type="text"
              name="website"
              className="form-input mb-2"
            />
          </Field>
          <p className="text-gray-500 text-xs">
            Editing your links is only available on mobile. Visit the PhotoBooth
            app and edit your profile to change the websites in your bio.
          </p>
        </FieldWrapper>

        <FieldWrapper>
          <Field className="block mb-2 font-medium" label="Bio">
            <textarea
              maxLength={150}
              className="form-input resize-none h-24 mb-1"
              {...register("bio")}
            />
          </Field>
          <div className="flex justify-end">
            <span className="text-gray-500 text-xs">
              {bioWatch?.length} / 150
            </span>
          </div>
        </FieldWrapper>

        <FieldWrapper>
          <Field className="block mb-2 font-medium" label="Gender">
            <select
              className="form-input appearance-none pr-8"
              {...register("gender")}
            >
              <option>Male</option>
              <option>Female</option>
              <option>Prefer not to say</option>
              <option>Custom</option>
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
              <ArrowIcon className="w-4 h-4 text-gray-400" />
            </div>
          </Field>
          <p className="text-gray-500 text-xs mt-2">
            This won't be part of your public profile.
          </p>
        </FieldWrapper>

        <FieldWrapper>
          <PasswordReset />
          <div className="mb-6">
            <p className="text-gray-500 text-sm">
              Certain profile info, like your name, bio and links, is visible to
              everyone.
              <Link to="#" className="text-blue-500">
                See what profile info is visible
              </Link>
            </p>
          </div>
        </FieldWrapper>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-100 text-blue-500 px-6 py-2 rounded-md text-sm font-medium hover:bg-blue-200 transition"
          >
            {state?.loading ? "Submitting" : "Submit"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileEditPage;

const FieldWrapper = ({ children }) => {
  return (
    <div className="relative bg-white rounded-lg p-6 mb-6">{children}</div>
  );
};
