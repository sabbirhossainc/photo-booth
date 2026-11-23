import { useId, useState } from "react";
import Avatar from "./Avatar";
import { SendIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import { useAddComment } from "../../queries/usePostMutations";

export const MAX_COMMENT = 1000;

/**
 * Reply box used in the feed and on the post page.
 *
 * Enter or the send button posts. Blank text is never sent (the button is
 * disabled). The comment appears at once; if it fails, it disappears and the
 * text returns to the box so nothing the user typed is lost.
 */
const CommentForm = ({ postId, autoFocus = false, compact = false }) => {
  const { auth } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { mutate } = useAddComment(postId);
  const [text, setText] = useState("");
  const inputId = useId();

  const trimmed = text.trim();
  const canSend = trimmed.length > 0 && trimmed.length <= MAX_COMMENT;

  const send = () => {
    if (!requireAuth("Log in to reply.")) return;
    if (!canSend) return;
    const sent = trimmed;
    setText("");
    mutate(sent, { onError: () => setText((current) => current || sent) });
  };

  return (
    <form
      className={`flex items-center gap-3 ${compact ? "py-2" : "px-gutter py-3"}`}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {!compact && <Avatar user={auth?.user} size="sm" />}
      <label htmlFor={inputId} className="sr-only">
        Reply
      </label>
      <input
        id={inputId}
        type="text"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_COMMENT}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="send"
        placeholder={auth?.accessToken ? "Reply…" : "Log in to reply…"}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send reply"
        className="tap press text-accent-ink disabled:text-muted disabled:opacity-50"
      >
        <SendIcon className="h-5 w-5" />
      </button>
    </form>
  );
};

export default CommentForm;
