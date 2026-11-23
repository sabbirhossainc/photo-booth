import { memo } from "react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Caption from "./Caption";
import LikeButton from "./LikeButton";
import PostMedia from "./PostMedia";
import PostMenu from "./PostMenu";
import ShareButton from "./ShareButton";
import CommentForm from "./CommentForm";
import CountRoll from "../ui/CountRoll";
import { CommentIcon } from "../ui/icons";
import { PROFILE_ROUTE, POST_DETAILS_ROUTE } from "../../consts";
import { fullTime, timeAgo } from "../../utils/timeAgo";

/**
 * A post in the style of Threads: avatar column on the left, content on the
 * right (name and time, caption, rounded picture, icon actions, muted counts),
 * separated from the next post by a hairline rather than a box.
 *
 * @param {Object} props
 * @param {Object} props.post
 * @param {"feed" | "detail"} [props.variant] - "detail" is the post page: no inline reply box, and the avatar line continues into the replies
 * @param {boolean} [props.priority] - Load the picture immediately (first post on screen)
 * @param {() => void} [props.onDeleted]
 */
const PostRow = ({ post, variant = "feed", priority = false, onDeleted }) => {
  const isDetail = variant === "detail";
  const profile = `${PROFILE_ROUTE}/${post.user?._id}`;
  const postPath = `${POST_DETAILS_ROUTE}/${post._id}`;
  const replies = post.commentsCount ?? 0;

  return (
    <article className={`flex gap-3 px-4 pt-4 ${isDetail ? "" : "border-b border-line"}`} aria-label={`Post by ${post.user?.name ?? "a user"}`}>
      <div className="flex flex-col items-center">
        <Link to={profile} tabIndex={-1} aria-hidden="true">
          <Avatar user={post.user} />
        </Link>
        {isDetail && replies > 0 && <span className="mt-2 w-0.5 flex-1 rounded-full bg-line" aria-hidden="true" />}
      </div>

      <div className="min-w-0 flex-1 pb-3">
        <header className="flex items-center gap-2">
          <Link to={profile} className="truncate text-[15px] font-semibold hover:underline">
            {post.user?.name ?? "Unknown"}
          </Link>
          <Link to={postPath} className="text-sm text-muted hover:underline" tabIndex={-1}>
            <time dateTime={post.createdAt} title={fullTime(post.createdAt)}>
              {timeAgo(post.createdAt)}
            </time>
          </Link>
          <span className="ml-auto">
            <PostMenu post={post} onDeleted={onDeleted} />
          </span>
        </header>

        <Caption caption={post.caption} className="mt-0.5" />

        {post.image && (
          <div className="mt-3">
            <PostMedia post={post} link={!isDetail} priority={priority} transitionName={isDetail} />
          </div>
        )}

        <div className="-ml-2.5 mt-1 flex items-center">
          <LikeButton post={post} />
          {isDetail ? (
            <span className="tap text-fg" aria-hidden="true">
              <CommentIcon />
            </span>
          ) : (
            <Link to={postPath} viewTransition className="tap press text-fg" aria-label={`Reply, ${replies} replies`}>
              <CommentIcon />
            </Link>
          )}
          <ShareButton post={post} />
        </div>

        <p className="text-sm text-muted">
          <span>
            {replies} {replies === 1 ? "reply" : "replies"}
          </span>
          <span aria-hidden="true"> · </span>
          <span>
            <CountRoll value={post.likesCount ?? 0} /> {post.likesCount === 1 ? "like" : "likes"}
          </span>
        </p>

        {!isDetail && <CommentForm postId={post._id} compact />}
      </div>
    </article>
  );
};

export default memo(PostRow);
