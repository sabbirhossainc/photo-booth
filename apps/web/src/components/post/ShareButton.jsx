import { ShareIcon } from "../ui/icons";
import { useToast } from "../../hooks/useToast";
import { sharePost } from "../../utils/sharePost";

/** Share: the device's share sheet if there is one, otherwise copy the full link. */
const ShareButton = ({ post }) => {
  const toast = useToast();

  const onPress = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const result = await sharePost({
      postId: post._id,
      title: `${post.user?.name ?? "Someone"} on Photo Booth`,
      text: post.caption?.slice(0, 100) ?? "",
    });
    // Only results that are not otherwise visible need a message
    if (result === "copied") toast.success("Link copied");
    if (result === "failed") toast.error("Couldn't copy the link.");
  };

  return (
    <button type="button" onClick={onPress} aria-label="Share" className="tap press text-fg">
      <ShareIcon />
    </button>
  );
};

export default ShareButton;
