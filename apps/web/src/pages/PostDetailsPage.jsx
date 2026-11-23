import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence } from "motion/react";
import PostRow from "../components/post/PostRow";
import ReplyRow from "../components/post/ReplyRow";
import CommentForm from "../components/post/CommentForm";
import MoreFromAuthor from "../components/post/MoreFromAuthor";
import ErrorState from "../components/ui/ErrorState";
import { PostRowSkeleton, RepliesSkeleton } from "../components/ui/Skeleton";
import { BackIcon } from "../components/ui/icons";
import { usePostQuery } from "../queries/usePosts";
import Seo from "../seo/Seo";
import { SITE_URL } from "../seo/site";
import { buildMeta, postJsonLd, postMeta } from "../seo/seoCore";
import { getErrorMessage } from "../utils/getErrorMessage";
import { HOME_ROUTE } from "../consts";

const TopBar = () => {
  const navigate = useNavigate();
  // Go back to where the user came from; a shared link opened directly has nothing to go back to
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate(HOME_ROUTE, { viewTransition: true }));

  return (
    <div className="sticky top-14 z-20 flex h-12 items-center gap-1 border-b border-line bg-surface/90 px-2.5 backdrop-blur md:top-0 md:rounded-t-[var(--radius-card)]">
      <button type="button" onClick={goBack} className="tap press" aria-label="Back">
        <BackIcon />
      </button>
      <h1 className="text-base font-bold">Post</h1>
    </div>
  );
};

const PostDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: post, isPending, isError, error, refetch, isRefetching } = usePostQuery(id);

  let body;
  if (isPending && !post) {
    body = (
      <>
        <PostRowSkeleton />
        <RepliesSkeleton />
      </>
    );
  } else if (isError && !post) {
    const missing = error?.response?.status === 404;
    body = missing ? (
      <ErrorState
        title="This post isn't available"
        message="It may have been deleted, or the link may be wrong."
        onRetry={() => navigate(HOME_ROUTE, { viewTransition: true })}
      />
    ) : (
      <ErrorState title="Couldn't load this post" message={getErrorMessage(error)} onRetry={refetch} retrying={isRefetching} />
    );
  } else {
    const loadingReplies = post.comments === undefined; // a preview from the feed: replies still on their way
    body = (
      <>
        <PostRow post={post} variant="detail" priority onDeleted={() => navigate(HOME_ROUTE, { viewTransition: true, replace: true })} />

        <div className="border-b border-line">
          <CommentForm postId={post._id} />
        </div>

        {loadingReplies ? (
          <RepliesSkeleton count={Math.min(3, post.commentsCount || 1)} />
        ) : (
          <ul aria-label="Replies" className="pt-3">
            <AnimatePresence initial={false}>
              {post.comments.map((comment, index) => (
                <ReplyRow key={comment._id} comment={comment} postId={post._id} last={index === post.comments.length - 1} />
              ))}
            </AnimatePresence>
          </ul>
        )}

        {post.user && <MoreFromAuthor author={post.user} currentPostId={post._id} />}
        <p className="sr-only">
          <Link to={HOME_ROUTE}>Back to the feed</Link>
        </p>
      </>
    );
  }

  // Metadata follows the data: the post once it is loaded, a neutral page while it loads, noindex if it is gone
  const missing = isError && !post;
  const meta = post
    ? postMeta({ siteUrl: SITE_URL, post })
    : buildMeta({ siteUrl: SITE_URL, path: `/post/${id}`, title: missing ? "Post not available" : "Post", noindex: true });

  return (
    <div className="column md:py-4">
      <Seo meta={meta} jsonLd={post ? postJsonLd({ siteUrl: SITE_URL, post }) : undefined} />
      <div className="column-card min-h-[70dvh] pb-6">
        <TopBar />
        {body}
      </div>
    </div>
  );
};

export default PostDetailsPage;
