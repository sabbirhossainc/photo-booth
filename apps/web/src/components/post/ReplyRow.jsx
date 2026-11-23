import { useState } from "react";
import { Link } from "react-router-dom";
import { m } from "motion/react";
import Avatar from "./Avatar";
import Menu, { MenuItem } from "../ui/Menu";
import ConfirmDialog from "../ui/ConfirmDialog";
import { EditIcon, MoreIcon, TrashIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useDeleteComment, useEditComment } from "../../queries/usePostMutations";
import { isEdited } from "../../cache/postUpdaters";
import { timeAgo, fullTime } from "../../utils/timeAgo";
import { PROFILE_ROUTE } from "../../consts";
import { MAX_COMMENT } from "./CommentForm";

/**
 * One reply on the post page, styled like a post: avatar column joined to the
 * post above by a thin line, name and time, text. The author can edit it in
 * place or delete it (after confirming); nobody else is offered those.
 */
const ReplyRow = ({ comment, postId, last = false }) => {
  const { auth } = useAuth();
  const { mutate: edit } = useEditComment(postId);
  const { mutate: remove } = useDeleteComment(postId);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [confirming, setConfirming] = useState(false);

  const isOwner = Boolean(auth?.user?._id) && comment.userId === auth.user._id && !comment.pending;
  const profile = `${PROFILE_ROUTE}/${comment.user?._id ?? comment.userId}`;

  const save = (event) => {
    event.preventDefault();
    const text = draft.trim();
    setEditing(false);
    if (text && text !== comment.text) edit({ commentId: comment._id, text });
  };

  return (
    <m.li
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: comment.pending ? 0.65 : 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex gap-3 px-gutter"
    >
      {/* Avatar column: the thread line runs down to the next reply */}
      <div className="flex shrink-0 flex-col items-center">
        <Link to={profile} aria-hidden="true" tabIndex={-1}>
          <Avatar user={comment.user} size="sm" />
        </Link>
        {!last && <span className="mt-1 w-0.5 flex-1 rounded-full bg-line" aria-hidden="true" />}
      </div>

      <div className={`min-w-0 flex-1 ${last ? "pb-3" : "pb-5"}`}>
        <div className="flex h-8 items-center gap-2">
          <Link to={profile} className="truncate text-[15px] font-semibold hover:underline">
            {comment.user?.name ?? "Unknown"}
          </Link>
          <time dateTime={comment.createdAt} title={fullTime(comment.createdAt)} className="text-sm text-muted">
            {comment.pending ? "now" : timeAgo(comment.createdAt)}
          </time>
          {isEdited(comment) && <span className="text-sm text-muted">· edited</span>}
          {isOwner && (
            <span className="ml-auto">
              <Menu
                trigger={
                  <button type="button" className="tap press -mr-2.5 text-muted hover:text-fg" aria-label="Reply options">
                    <MoreIcon className="h-5 w-5" />
                  </button>
                }
              >
                <MenuItem
                  onSelect={() => {
                    setDraft(comment.text);
                    setEditing(true);
                  }}
                >
                  <EditIcon className="h-5 w-5" />
                  Edit
                </MenuItem>
                <MenuItem danger onSelect={() => setConfirming(true)}>
                  <TrashIcon className="h-5 w-5" />
                  Delete
                </MenuItem>
              </Menu>
            </span>
          )}
        </div>

        {editing ? (
          <form onSubmit={save} className="mt-1 flex flex-col gap-2">
            <label htmlFor={`edit-${comment._id}`} className="sr-only">
              Edit reply
            </label>
            <textarea
              id={`edit-${comment._id}`}
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_COMMENT}
              rows={2}
              className="input resize-none"
              onKeyDown={(event) => event.key === "Escape" && setEditing(false)}
            />
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary min-h-10 px-gutter" disabled={!draft.trim()}>
                Save
              </button>
              <button type="button" className="btn min-h-10 px-gutter" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-snug">{comment.text}</p>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this reply?"
        onConfirm={() => remove(comment._id)}
      />
    </m.li>
  );
};

export default ReplyRow;
