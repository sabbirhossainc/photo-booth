import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import AuthLayout from "../components/auth/AuthLayout";
import TextField from "../components/common/TextField";
import { api } from "../api";
import { getErrorMessage } from "../utils/getErrorMessage";
import { FORGOT_PASSWORD_ENDPOINT, LOGIN_ROUTE } from "../consts";

/**
 * Ask for a reset link. The answer is the same for every address, so the page
 * can't be used to find out who has an account. The only different answer is
 * "email unavailable", when the server can't send mail at all.
 */
const ForgotPasswordPage = () => {
  const [sentTo, setSentTo] = useState("");
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const submit = async ({ email }) => {
    setFormError("");
    try {
      await api.post(FORGOT_PASSWORD_ENDPOINT, { email: email.trim() });
      setSentTo(email.trim());
    } catch (error) {
      setFormError(
        error?.response?.data?.code === "EMAIL_UNAVAILABLE"
          ? "Password reset email is temporarily unavailable. Please try again later."
          : getErrorMessage(error, "Couldn't send the reset email. Please try again.")
      );
    }
  };

  const back = (
    <Link to={LOGIN_ROUTE} className="font-semibold text-accent-ink hover:underline">
      Back to log in
    </Link>
  );

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" seoTitle="Forgot password" noindex footer={back}>
        <p role="status" className="text-center text-sm leading-relaxed">
          If <strong className="break-all">{sentTo}</strong> is registered, a reset link is on its way. It works once and
          expires in 1 hour.
        </p>
        <p className="mt-3 text-center text-sm text-muted">Nothing there? Check your spam folder.</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot your password?" seoTitle="Forgot password" subtitle="Enter your email and we'll send you a link to choose a new one." footer={back}>
      <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          error={errors.email}
          {...register("email", {
            required: "Enter your email",
            pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" },
          })}
        />

        {formError && (
          <p role="alert" className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
