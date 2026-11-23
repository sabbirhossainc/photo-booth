import { m } from "motion/react";
import { HeartIcon } from "../ui/icons";
import { useAuth } from "../../hooks/useAuth";
import { useRequireAuth } from "../../hooks/useRequireAuth";
import { useLikeMutation } from "../../queries/usePostMutations";

/**
 * Heart button. Pressing it flips the heart and the count at once; the request
 * runs in the background and is undone with a message only if it fails.
 * Liking plays a short spring pop; unliking just changes back.
 */
const LikeButton = ({ post }) => {
  const { auth } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { mutate } = useLikeMutation(post._id);
  const liked = Boolean(post.likedByMe);

  const onPress = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!requireAuth("Log in to like posts.")) return; // signed out: asks to log in
    if (!auth?.user) return;
    mutate({ liked: !liked });
  };

  return (
    <button
      type="button"
      onClick={onPress}
      aria-pressed={liked}
      aria-label={liked ? "Unlike" : "Like"}
      className="tap press text-fg"
    >
      <m.span
        key={liked ? "liked" : "unliked"}
        className="inline-flex"
        initial={liked ? { scale: 0.55 } : false}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 520, damping: 11 }}
      >
        <HeartIcon filled={liked} className={`h-6 w-6 ${liked ? "text-accent" : ""}`} />
      </m.span>
    </button>
  );
};

export default LikeButton;
