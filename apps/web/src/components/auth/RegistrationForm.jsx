import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import TextField from "../common/TextField";
import PasswordStrengthIndicator from "../common/PasswordStrengthIndicator";
import { api } from "../../api";
import { getPasswordStrength } from "../../helpers";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { LOGIN_ROUTE, REGISTER_ENDPOINT } from "../../consts";

const RegistrationForm = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const submit = async (values) => {
    setFormError("");
    try {
      await api.post(REGISTER_ENDPOINT, { name: values.name.trim(), email: values.email.trim(), password: values.password });
      // Keep where they were headed so logging in takes them back there
      navigate(LOGIN_ROUTE, { replace: true, state: { ...location.state, notice: "Account created. Log in to get started." } });
    } catch (error) {
      setFormError(getErrorMessage(error, "Couldn't create your account. Please try again."));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-4">
      <TextField
        label="Name"
        autoComplete="name"
        error={errors.name}
        {...register("name", { required: "Enter your name", validate: (v) => v.trim().length >= 2 || "Your name needs at least 2 characters" })}
      />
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
      <div>
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password}
          hint="At least 8 characters."
          {...register("password", {
            required: "Choose a password",
            minLength: { value: 8, message: "Your password must be at least 8 characters" },
          })}
        />
        <PasswordStrengthIndicator strength={getPasswordStrength(watch("password") ?? "")} />
      </div>

      {formError && (
        <p role="alert" className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting ? "Creating your account…" : "Sign up"}
      </button>
    </form>
  );
};

export default RegistrationForm;
