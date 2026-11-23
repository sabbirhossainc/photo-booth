import { useState } from "react";
import Dialog from "../ui/Dialog";
import { useEditCaption } from "../../queries/usePostMutations";

const MAX_CAPTION = 2200;

/** Edit the caption of your own post. The new text shows at once; a failure puts the old one back. */
const CaptionEditDialog = ({ post, open, onOpenChange }) => {
  const { mutate } = useEditCaption(post._id);
  const [text, setText] = useState(post.caption ?? "");

  const changed = text.trim() !== (post.caption ?? "").trim();

  const save = (event) => {
    event.preventDefault();
    if (!changed) return onOpenChange(false);
    onOpenChange(false);
    mutate(text.trim());
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (next) setText(post.caption ?? ""); onOpenChange(next); }} title="Edit caption" size="md">
      <form onSubmit={save} className="flex flex-col gap-3 px-gutter pt-2 pb-5">
        <label htmlFor={`caption-${post._id}`} className="sr-only">
          Caption
        </label>
        <textarea
          id={`caption-${post._id}`}
          data-autofocus
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_CAPTION}
          rows={5}
          className="input resize-none"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted" aria-live="polite">
            {MAX_CAPTION - text.length} characters left
          </span>
          <button type="submit" className="btn btn-primary" disabled={!changed}>
            Save
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default CaptionEditDialog;
