import { useEffect, useId, useRef, useState } from "react";
import Avatar from "../post/Avatar";
import { CloseIcon, ImageIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useCreatePost } from "../../queries/useCreatePost";
import { validateImage } from "../../utils/uploadImage";
import { getErrorMessage } from "../../utils/getErrorMessage";

export const MAX_CAPTION = 2200;

/**
 * New post: pick a photo (with a preview), write a caption, press Post.
 * Shared by the composer dialog/sheet and the full-page /create-post route.
 *
 * A post needs a photo; that and the 5 MB image limit are checked before
 * anything is sent. The Post button shows its own busy state and ignores a
 * second press while uploading.
 *
 * @param {Object} props
 * @param {(post: Object) => void} props.onDone - Called after the post is created
 */
const ComposerForm = ({ onDone }) => {
  const { auth } = useAuth();
  const { mutate, isPending } = useCreatePost();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const input = useRef(null);
  const captionId = useId();

  // Preview from the file in memory; release it when replaced or closed
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (event) => {
    const picked = event.target.files?.[0];
    event.target.value = ""; // picking the same file again must still fire
    if (!picked) return;
    const problem = validateImage(picked);
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    setFile(picked);
  };

  const clear = () => {
    setFile(null);
    setPreview("");
  };

  const submit = (event) => {
    event.preventDefault();
    if (isPending) return;
    if (!file) {
      setError("Choose a photo to post.");
      return;
    }
    setError("");
    mutate({ file, caption }, { onSuccess: onDone, onError: (failure) => setError(getErrorMessage(failure, "Couldn't create the post.")) });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 px-gutter pt-2 pb-5" noValidate>
      <div className="flex gap-3">
        <Avatar user={auth?.user} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{auth?.user?.name}</p>
          <label htmlFor={captionId} className="sr-only">
            Caption
          </label>
          <textarea
            id={captionId}
            data-autofocus
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            maxLength={MAX_CAPTION}
            rows={3}
            placeholder="What's new?"
            className="mt-1 w-full resize-none bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </div>
      </div>

      {preview ? (
        <div className="relative overflow-hidden rounded-2xl bg-surface-2">
          <img src={preview} alt="Preview of your photo" className="max-h-[50dvh] w-full object-contain" />
          <button
            type="button"
            onClick={clear}
            disabled={isPending}
            aria-label="Remove photo"
            className="tap absolute top-2 right-2 h-9 min-h-9 w-9 min-w-9 bg-black/60 text-white hover:bg-black/75"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="btn btn-block !min-h-24 flex-col !rounded-2xl border-dashed text-muted">
          <ImageIcon className="h-7 w-7" />
          Add a photo
        </button>
      )}
      <input ref={input} type="file" accept="image/*" onChange={pick} className="sr-only" tabIndex={-1} aria-label="Choose a photo" />

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted" aria-live="polite">
          {MAX_CAPTION - caption.length} left
        </span>
        <button type="submit" className="btn btn-primary min-w-28" disabled={isPending} aria-busy={isPending}>
          {isPending ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
};

export default ComposerForm;
