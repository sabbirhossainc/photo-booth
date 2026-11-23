import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import TextField from "../common/TextField";
import { api } from "../../api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { saveToLocalStorage } from "../../helpers/localStorage";
import { patchUserEverywhere } from "../../cache/patchUser";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { CURRENT_USER_ENDPOINT } from "../../consts";

const BIO_MAX = 150;
const GENDERS = ["Male", "Female", "Prefer not to say", "Custom"];

/** Name, bio, website and gender. */
const ProfileForm = () => {
  const { auth, setAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { name = "", bio = "", website = "", gender = "Prefer not to say" } = auth?.user ?? {};

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isDirty },
    reset,
  } = useForm({ defaultValues: { name, bio, website, gender } });

  const { mutate, isPending } = useMutation({
    mutationFn: async (values) => (await api.patch(CURRENT_USER_ENDPOINT, values)).data,
    onSuccess: (user) => {
      setAuth((previous) => {
        const next = { ...previous, user };
        saveToLocalStorage("auth:cred", next);
        return next;
      });
      patchUserEverywhere(queryClient, user);
      reset({ name: user.name, bio: user.bio ?? "", website: user.website ?? "", gender: user.gender ?? gender });
      toast.success("Profile saved");
    },
    onError: (error) => toast.error(getErrorMessage(error, "Couldn't save your profile.")),
  });

  return (
    <form onSubmit={handleSubmit((values) => mutate(values))} noValidate className="flex flex-col gap-4">
      <TextField
        label="Name"
        autoComplete="name"
        error={errors.name}
        {...register("name", { required: "Enter your name", validate: (v) => v.trim().length >= 2 || "Your name needs at least 2 characters" })}
      />

      <div>
        <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold">
          Bio
        </label>
        <textarea id="bio" rows={3} maxLength={BIO_MAX} className="input resize-none" {...register("bio")} />
        <p className="mt-1.5 text-right text-xs text-muted" aria-live="polite">
          {(watch("bio") ?? "").length} / {BIO_MAX}
        </p>
      </div>

      <TextField
        label="Website"
        type="text"
        autoCapitalize="none"
        hint="Shown on your profile if it's a web address."
        error={errors.website}
        {...register("website")}
      />

      <div>
        <label htmlFor="gender" className="mb-1.5 block text-sm font-semibold">
          Gender
        </label>
        <select id="gender" className="input" {...register("gender")}>
          {GENDERS.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <p className="mt-1.5 text-sm text-muted">This won't be part of your public profile.</p>
      </div>

      <button type="submit" className="btn btn-primary self-end" disabled={isPending || !isDirty} aria-busy={isPending}>
        {isPending ? "Saving…" : "Save"}
      </button>
    </form>
  );
};

export default ProfileForm;
