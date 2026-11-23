import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import PostRow from "../post/PostRow";
import ErrorState from "../ui/ErrorState";
import { FeedSkeleton } from "../ui/Skeleton";
import { useFeed } from "../../queries/usePosts";
import { useAuth } from "../../hooks/useAuth";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { POST_CREATE_ROUTE } from "../../consts";

/**
 * The home feed.
 *
 * - First visit: post-shaped skeletons. Coming back: the cached posts show at
 *   once and refresh quietly.
 * - More posts load as the end approaches (600px early), appended in order.
 * - If loading fails there is a Retry, never a blank page.
 * - Actions on a post change only that post; nothing here shows a page-level
 *   loading state, so the list never moves under the reader.
 */
const FeedList = () => {
  const { auth } = useAuth();
  const { data, isPending, isError, error, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = useFeed();
  const posts = data?.pages.flat() ?? [];

  const sentinel = useRef(null);
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) fetchNextPage();
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, posts.length]);

  if (isPending) return <FeedSkeleton count={3} />;

  if (isError && posts.length === 0) {
    return <ErrorState title="Couldn't load posts" message={getErrorMessage(error)} onRetry={refetch} retrying={isRefetching} />;
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <h2 className="text-lg font-bold">No posts yet</h2>
        <p className="max-w-sm text-sm text-muted">Be the first to share a photo.</p>
        {auth?.accessToken && (
          <Link to={POST_CREATE_ROUTE} className="btn btn-primary">
            Create a post
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      {/* initial={false}: posts already on screen do not animate; later ones fade in, deleted ones fade out */}
      <AnimatePresence initial={false}>
        {posts.map((post, index) => (
          <m.div
            key={post._id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, overflow: "hidden" }}
            transition={{ duration: 0.22, ease: "easeOut" }}
          >
            <PostRow post={post} priority={index === 0} />
          </m.div>
        ))}
      </AnimatePresence>

      {isFetchingNextPage && <FeedSkeleton count={1} />}

      {isFetchNextPageError && (
        <ErrorState title="Couldn't load more posts" message={getErrorMessage(error)} onRetry={() => fetchNextPage()} />
      )}

      {hasNextPage ? (
        <div ref={sentinel} className="h-px" aria-hidden="true" />
      ) : (
        <p className="py-10 text-center text-sm text-muted">You're all caught up.</p>
      )}
    </>
  );
};

export default FeedList;
