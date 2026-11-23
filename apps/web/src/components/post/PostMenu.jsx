import { useState } from "react";
import Menu, { MenuItem } from "../ui/Menu";
import ConfirmDialog from "../ui/ConfirmDialog";
import CaptionEditDialog from "./CaptionEditDialog";
import { EditIcon, MoreIcon, TrashIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useDeletePost } from "../../queries/usePostMutations";

/**
 * The "..." menu on a post. Only the author sees it (edit caption, delete).
 * Deleting asks first, then the post leaves everywhere at once.
 *
 * @param {Object} props
 * @param {Object} props.post
 * @param {() => void} [props.onDeleted] - Called as soon as deleting starts (the post page uses it to go back to the feed)
 */
const PostMenu = ({ post, onDeleted }) => {
  const { auth } = useAuth();
  const { mutate: deletePost } = useDeletePost();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const isOwner = Boolean(auth?.user?._id) && post.user?._id === auth.user._id;
  if (!isOwner) return null;

  return (
    <>
      <Menu
        trigger={
          <button type="button" className="tap press -mr-2.5 text-muted hover:text-fg" aria-label="Post options">
            <MoreIcon />
          </button>
        }
      >
        <MenuItem onSelect={() => setEditing(true)}>
          <EditIcon className="h-5 w-5" />
          Edit caption
        </MenuItem>
        <MenuItem danger onSelect={() => setConfirming(true)}>
          <TrashIcon className="h-5 w-5" />
          Delete
        </MenuItem>
      </Menu>

      <CaptionEditDialog post={post} open={editing} onOpenChange={setEditing} />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this post?"
        description="It will be removed for everyone, along with its comments. This can't be undone."
        onConfirm={() => {
          onDeleted?.();
          deletePost(post._id);
        }}
      />
    </>
  );
};

export default PostMenu;
