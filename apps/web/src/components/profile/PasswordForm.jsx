import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import TextField from "../common/TextField";
import PasswordStrengthIndicator from "../common/PasswordStrengthIndicator";
import { api } from "../../api";
import { useToast } from "../../hooks/useToast";
import { getPasswordStrength } from "../../helpers";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { CHANGE_PASSWORD_ENDPOINT } from "../../consts";

const MIN_LENGTH = 6;

/**
 * Change your password. A wrong current password, or the shared demo account's
 * locked password, shows the server's message and does not touch your session.
 */
const PasswordForm = () => {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm();

  const { mutate, isPending } = useMutation({
    mutationFn: ({ currentPassword, newPassword }) => api.patch(CHANGE_PASSWORD_ENDPOINT, { currentPassword, newPassword }),
    onSuccess: () => {
      reset();
      toast.success("Password changed");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn't change your password.")),
  });

  const next = watch("newPassword") ?? "";

  return (
    <form onSubmit={handleSubmit((values) => mutate(values))} noValidate className="flex flex-col gap-4">
      <TextField
        label="Current password"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword}
        {...register("currentPassword", { required: "Enter your current password" })}
      />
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
        <PasswordStrengthIndicator strength={getPasswordStrength(next)} />
      </div>
      <TextField
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        error={errors.confirm}
        {...register("confirm", { required: "Type the password again", validate: (value) => value === next || "The passwords don't match" })}
      />
      <button type="submit" className="btn btn-primary self-end" disabled={isPending} aria-busy={isPending}>
        {isPending ? "Changing…" : "Change password"}
      </button>
    </form>
  );
};

export default PasswordForm;
