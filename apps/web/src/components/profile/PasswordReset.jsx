import Field from "../common/Field";

import { useEffect, useState } from "react";
import { useAxios, useDialog, useProfile } from "../../hooks";
import { actions } from "../../actions";
import { CHANGE_PASSWORD_ENDPOINT } from "../../consts";
import { getPasswordStrength } from "../../helpers/index";
import PasswordStrengthIndicator from "../common/PasswordStrengthIndicator";
import ToastDialog from "../modals/ToastDialog";

const PasswordReset = () => {
  const { state, dispatch } = useProfile();
  const { api } = useAxios();

  const [show, setShow] = useState(false);
  const [newShow, setNewShow] = useState(false);
  const [strength, setStrength] = useState(0);
  const [error, setError] = useState({ status: false, message: "" });
  const [passwords, setPasswords] = useState({
    newPassword: "",
    currentPassword: "",
    confirmNewPassword: "",
  });

  const handleReset = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    const formData = {
      newPassword: passwords.newPassword,
      currentPassword: passwords.currentPassword,
    };

    dispatch({ type: actions.profile.DATA_FETCHING });

    try {
      const response = await api.patch(CHANGE_PASSWORD_ENDPOINT, formData);
      console.log("🚀 ~ handleReset ~ response:", response);

      if (response.status === 200) {
        dispatch({
          type: actions.profile.USER_PASSWORD_RESET,
          success: response.data.message,
        });
      }
    } catch ({ response }) {
      dispatch({
        type: actions.profile.DATA_FETCH_ERROR,
        error: response?.data?.message,
      });
    } finally {
      setPasswords({
        newPassword: "",
        currentPassword: "",
        confirmNewPassword: "",
      });
    }
  };

  useEffect(() => {
    const { newPassword, confirmNewPassword } = passwords;
    if (newPassword !== confirmNewPassword) {
      setError({
        status: true,
        message: "Password must be same!",
      });
    } else {
      setError({ status: false, message: "" });
    }

    if (newPassword.length > 0) {
      setStrength(getPasswordStrength(newPassword));
    } else {
      setStrength(0);
    }
  }, [passwords]);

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
    <>
      <h2 className="font-medium text-lg mb-4">Change Password</h2>

      <div className="mb-4">
        <Field className="block mb-2 text-sm" label="Current Password">
          <input
            id="currentPassword"
            type={show ? "text" : "password"}
            name="currentPassword"
            value={passwords.currentPassword}
            onChange={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setPasswords((prev) => ({
                ...prev,
                currentPassword: e.target.value,
              }));
            }}
            className="form-input pr-10"
            placeholder="Enter your current password"
          />
          <ShowBtn
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setShow((prev) => !prev);
            }}
          />
        </Field>
      </div>

      <div className="mb-4">
        <Field
          className="block mb-2 text-sm"
          label="New Password"
          error={error}
        >
          <input
            id="newPassword"
            type={newShow ? "text" : "password"}
            name="newPassword"
            value={passwords.newPassword}
            onChange={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setPasswords((prev) => ({
                ...prev,
                newPassword: e.target.value,
              }));
            }}
            className="form-input pr-10 mb-1"
            placeholder="Enter new password"
          />
          <ShowBtn
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setNewShow((prev) => !prev);
            }}
          />
        </Field>

        <PasswordStrengthIndicator key={strength} strength={strength} />

        <p className="text-xs text-gray-500 mb-3">
          For a strong password, use at least 8 characters with a mix of
          letters, numbers, and symbols.
        </p>
      </div>

      <div className="mb-4">
        <Field
          className="block mb-2 text-sm"
          label="Confirm New Password"
          error={error}
        >
          <input
            id="confirmNewPassword"
            type={newShow ? "text" : "password"}
            name="confirmNewPassword"
            className="form-input pr-10"
            value={passwords.confirmNewPassword}
            onChange={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setPasswords((prev) => ({
                ...prev,
                confirmNewPassword: e.target.value,
              }));
            }}
            placeholder="Confirm new password"
          />

          <ShowBtn
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setNewShow((prev) => !prev);
            }}
          />
        </Field>
      </div>

      <button
        onClick={handleReset}
        disabled={state?.loading}
        className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-600 transition"
      >
        {state?.loading ? "Changing Password" : "Change Password"}
      </button>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          After changing your password, you'll be logged out of all devices
          except the ones you're using now.
        </p>
      </div>
    </>
  );
};

export default PasswordReset;

const ShowBtn = (props) => {
  return (
    <button
      className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 text-sm"
      {...props}
    >
      Show
    </button>
  );
};
