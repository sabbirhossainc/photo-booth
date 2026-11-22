import Field from "../common/Field";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

import { api } from "../../api/index";
import { useState } from "react";
import { DEMO_LOGIN_ENDPOINT, HOME_ROUTE, LOGIN_ENDPOINT, PROFILE_EDIT_ROUTE } from "../../consts";
import { saveToLocalStorage } from "../../helpers/localStorage";
import { useDialog } from "../../hooks";
import SuccessDialog from "../modals/SuccessDialog";
import ToastDialog from "../modals/ToastDialog";

const LoginForm = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm();

  const [show, setShow] = useState(false);

  const [loginSuccess, setLoginSuccess] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  // One click: log in as the shared demo account and go to the feed
  const tryDemo = async () => {
    setDemoLoading(true);
    try {
      const response = await api.post(DEMO_LOGIN_ENDPOINT);
      setAuth(response.data);
      saveToLocalStorage("auth:cred", response.data);
      navigate(HOME_ROUTE);
    } catch ({ response }) {
      setError("root.random", {
        type: "random",
        message: response?.data?.message || "The demo is unavailable right now",
      });
    } finally {
      setDemoLoading(false);
    }
  };

  const submitForm = async (formData) => {
    try {
      const response = await api.post(LOGIN_ENDPOINT, formData);

      if (response.status === 200) {
        const { accessToken } = response.data;
        if (accessToken) {
          setLoginSuccess(true);
          setAuth(response.data);
          saveToLocalStorage("auth:cred", response.data);
          navigate(PROFILE_EDIT_ROUTE);
        }
      }
    } catch ({ response }) {
      setError("root.random", {
        type: "random",
        message: response?.data?.message,
      });
    }
  };

  useDialog({
    trigger: loginSuccess,
    destination: null,
    jsx: <SuccessDialog text={"Wellcome Back"} />,
  });

  useDialog({
    trigger: errors?.root?.random?.message,
    destination: null,
    jsx: <ToastDialog message={errors?.root?.random?.message} type="error" />,
  });

  return (
    <form onSubmit={handleSubmit(submitForm)}>
      <FieldWrapper>
        <Field error={errors.email}>
          <input
            {...register("email", {
              required: "Phone number, username, or email is Required",
            })}
            id="email"
            type="text"
            name="email"
            className="form-input"
            placeholder="Phone number, username, or email"
            aria-label="Phone number, username, or email"
          />
        </Field>
      </FieldWrapper>

      <FieldWrapper>
        <Field error={errors.password}>
          <input
            {...register("password", {
              required: "Password is required",
            })}
            id="password"
            type={show ? "text" : "password"}
            name="password"
            className="form-input"
            placeholder="Password"
            aria-label="Password"
          />
          <button
            onClick={() => setShow((prev) => !prev)}
            type="button"
            className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 text-xs"
          >
            Show
          </button>
        </Field>
      </FieldWrapper>

      <div className="mb-4">
        <button type="submit" className="login-button">
          Log in
        </button>
      </div>

      <div className="or-separator">OR</div>

      <div className="mb-4">
        <button type="button" className="login-button" onClick={tryDemo} disabled={demoLoading}>
          {demoLoading ? "Opening the demo..." : "Try the demo"}
        </button>
      </div>
    </form>
  );
};

export default LoginForm;

const FieldWrapper = ({ children, className }) => {
  return (
    <div className={className ?? "mb-3"}>
      <div className="relative">{children}</div>
    </div>
  );
};
