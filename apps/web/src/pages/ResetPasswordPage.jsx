import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthLayout from "../components/auth/AuthLayout";
import TextField from "../components/common/TextField";
import PasswordStrengthIndicator from "../components/common/PasswordStrengthIndicator";
import { api } from "../api";
import { getPasswordStrength } from "../helpers";
import { getErrorMessage } from "../utils/getErrorMessage";
import { FORGOT_PASSWORD_ROUTE, LOGIN_ROUTE, RESET_PASSWORD_ENDPOINT } from "../consts";

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const MIN_LENGTH = 6; // same rule as signup and password change

/** The token travels in the URL fragment (#token=...), which is never sent to a server. */
const readToken = (hash) => {
  const value = new URLSearchParams(hash.replace(/^#/, "")).get("token") ?? "";
  return TOKEN_PATTERN.test(value) ? value : "";
};

const ResetPasswordPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => readToken(location.hash));
  const [expired, setExpired] = useState(false);
  const [formError, setFormError] = useState("");

  // Take the token out of the address bar, history and any screenshot
  useEffect(() => {
    if (location.hash) navigate({ pathname: location.pathname, search: location.search, hash: "" }, { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const submit = async ({ newPassword }) => {
    setFormError("");
    try {
      await api.post(RESET_PASSWORD_ENDPOINT, { token, newPassword });
      navigate(LOGIN_ROUTE, { replace: true, state: { notice: "Password updated. Log in with your new password." } });
    } catch (error) {
      if (error?.response?.data?.code === "INVALID_RESET_TOKEN") setExpired(true);
      else setFormError(getErrorMessage(error, "Couldn't change your password. Please try again."));
    }
  };

  if (!token || expired) {
    return (
      <AuthLayout noindex seoTitle="Reset password" title="This link is no longer valid" subtitle="Reset links work once and expire after 1 hour.">
        <Link to={FORGOT_PASSWORD_ROUTE} className="btn btn-primary btn-block">
          Request a new link
        </Link>
        <p className="mt-4 text-center text-sm">
          <Link to={LOGIN_ROUTE} className="font-semibold text-accent-ink hover:underline">
            Back to log in
          </Link>
        </p>
      </AuthLayout>
    );
  }

  const password = watch("newPassword") ?? "";

  return (
    <AuthLayout noindex seoTitle="Reset password" title="Choose a new password" subtitle="Pick something you don't use anywhere else.">
      <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
        <div>
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            error={errors.newPassword}
            hint={`At least ${MIN_LENGTH} characters.`}
            {...register("newPassword", {
              required: "Choose a new password",
              minLength: { value: MIN_LENGTH, message: `Your password must be at least ${MIN_LENGTH} characters` },
            })}
          />
          <PasswordStrengthIndicator strength={getPasswordStrength(password)} />
        </div>

        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm}
          {...register("confirm", {
            required: "Type the password again",
            validate: (value) => value === password || "The passwords don't match",
          })}
        />

        {formError && (
          <p role="alert" className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? "Saving…" : "Change password"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
