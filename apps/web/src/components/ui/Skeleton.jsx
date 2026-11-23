/**
 * Placeholders shaped like the content that is loading, so the page does not
 * jump when the real thing arrives. The shimmer is CSS (.skeleton) and is
 * switched off by prefers-reduced-motion.
 */

export const Skeleton = ({ className = "" }) => <div className={`skeleton ${className}`} aria-hidden="true" />;

const Wrapper = ({ label, className = "", children }) => (
  <div role="status" aria-busy="true" aria-label={label} className={className}>
    {children}
  </div>
);

/** One post row: avatar column, name line, text lines, media block, actions. */
export const PostRowSkeleton = () => (
  <div className="flex gap-3 border-b border-line px-4 py-4" aria-hidden="true">
    <Skeleton className="h-10 w-10 shrink-0 !rounded-full" />
    <div className="min-w-0 flex-1 space-y-3">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="aspect-[4/5] w-full !rounded-2xl" />
      <div className="flex gap-4">
        <Skeleton className="h-6 w-6 !rounded-full" />
        <Skeleton className="h-6 w-6 !rounded-full" />
        <Skeleton className="h-6 w-6 !rounded-full" />
      </div>
    </div>
  </div>
);

export const FeedSkeleton = ({ count = 3 }) => (
  <Wrapper label="Loading posts">
    {Array.from({ length: count }, (_, index) => (
      <PostRowSkeleton key={index} />
    ))}
  </Wrapper>
);

export const ReplySkeleton = () => (
  <div className="flex gap-3 px-4 py-3" aria-hidden="true">
    <Skeleton className="h-8 w-8 shrink-0 !rounded-full" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-3.5 w-1/4" />
      <Skeleton className="h-3.5 w-4/5" />
    </div>
  </div>
);

export const RepliesSkeleton = ({ count = 3 }) => (
  <Wrapper label="Loading replies">
    {Array.from({ length: count }, (_, index) => (
      <ReplySkeleton key={index} />
    ))}
  </Wrapper>
);

export const ProfileHeaderSkeleton = () => (
  <Wrapper label="Loading profile" className="space-y-4 px-4 py-6">
    <div className="flex items-center gap-4">
      <Skeleton className="h-20 w-20 shrink-0 !rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
    <Skeleton className="h-4 w-4/5" />
  </Wrapper>
);

export const GridSkeleton = ({ count = 6 }) => (
  <Wrapper label="Loading photos" className="grid grid-cols-3 gap-1 px-1 md:gap-2">
    {Array.from({ length: count }, (_, index) => (
      <Skeleton key={index} className="aspect-square w-full !rounded-lg" />
    ))}
  </Wrapper>
);

export default Skeleton;
