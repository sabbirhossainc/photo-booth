import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import TextField from "../common/TextField";
import { api } from "../../api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { saveToLocalStorage } from "../../helpers/localStorage";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { fromLocation, getReturnPath } from "../../utils/returnTo";
import { DEMO_LOGIN_ENDPOINT, FORGOT_PASSWORD_ROUTE, LOGIN_ENDPOINT } from "../../consts";

/**
 * Log in with email and password, or with one click as the demo user. On
 * success the user goes back to the page they were on (or the feed).
 */
const LoginForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuth();
  const toast = useToast();
  const [demoBusy, setDemoBusy] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const finish = (session) => {
    saveToLocalStorage("auth:cred", session);
    setAuth(session);
    navigate(getReturnPath(location), { replace: true });
  };

  const submit = async (values) => {
    setFormError("");
    try {
      const { data } = await api.post(LOGIN_ENDPOINT, values);
      if (data?.accessToken) finish(data);
    } catch (error) {
      setFormError(getErrorMessage(error, "Couldn't log you in. Please try again."));
    }
  };

  const tryDemo = async () => {
    setDemoBusy(true);
    setFormError("");
    try {
      const { data } = await api.post(DEMO_LOGIN_ENDPOINT);
      finish(data);
    } catch (error) {
      toast.error(getErrorMessage(error, "The demo is unavailable right now."));
      setDemoBusy(false);
    }
  };

  const busy = isSubmitting || demoBusy;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        error={errors.email}
        {...register("email", { required: "Enter your email" })}
      />

      <div>
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password}
          {...register("password", { required: "Enter your password" })}
        />
        <div className="mt-2 text-right">
          <Link to={FORGOT_PASSWORD_ROUTE} state={fromLocation(location)} className="text-sm font-semibold text-accent-ink hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>

      {formError && (
        <p role="alert" className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-block" disabled={busy} aria-busy={isSubmitting}>
        {isSubmitting ? "Logging in…" : "Log in"}
      </button>

      <div className="or-separator !my-1">or</div>

      <button type="button" className="btn btn-block" onClick={tryDemo} disabled={busy} aria-busy={demoBusy}>
        {demoBusy ? "Opening the demo…" : "Try the demo"}
      </button>
    </form>
  );
};

export default LoginForm;
