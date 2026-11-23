import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Avatar from "../post/Avatar";
import { api } from "../../api";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { saveToLocalStorage } from "../../helpers/localStorage";
import { patchUserEverywhere } from "../../cache/patchUser";
import { uploadImage, validateImage } from "../../utils/uploadImage";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { CHANGE_USER_AVATAR } from "../../consts";

/** Change profile photo: upload straight to the media store, save the URL, update the nav and every cached post. */
const AvatarEditor = () => {
  const { auth, setAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const input = useRef(null);

  const { mutate, isPending } = useMutation({
    mutationFn: async (file) => {
      const { url, publicId } = await uploadImage(api, file, "avatar");
      return (await api.patch(CHANGE_USER_AVATAR, { avatar: url, avatarPublicId: publicId })).data.user;
    },
    onSuccess: (user) => {
      setAuth((previous) => {
        const next = { ...previous, user };
        saveToLocalStorage("auth:cred", next);
        return next;
      });
      patchUserEverywhere(queryClient, user); // the new picture is visible at once, so no success message
    },
    onError: (error) => toast.error(error?.response ? getErrorMessage(error) : error?.message || "Couldn't change your photo."),
  });

  const pick = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // picking the same file again must still fire
    if (!file) return;
    const problem = validateImage(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    mutate(file);
  };

  return (
    <div className="flex items-center gap-4">
      <Avatar user={auth?.user} size="lg" alt="Your profile picture" className={`!h-20 !w-20 ${isPending ? "opacity-50" : ""}`} />
      <div className="min-w-0">
        <p className="truncate text-lg font-bold">{auth?.user?.name}</p>
        <button type="button" onClick={() => input.current?.click()} disabled={isPending} aria-busy={isPending} className="btn mt-1 min-h-10 px-4">
          {isPending ? "Uploading…" : "Change photo"}
        </button>
        <input ref={input} type="file" accept="image/*" onChange={pick} className="sr-only" tabIndex={-1} aria-label="Choose a profile photo" />
      </div>
    </div>
  );
};

export default AvatarEditor;
