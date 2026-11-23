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

/** One post row: avatar and name line, text line, media block, actions. */
export const PostRowSkeleton = () => (
  <div className="space-y-3 border-b border-line px-gutter py-4" aria-hidden="true">
    <div className="flex h-10 items-center gap-3">
      <Skeleton className="h-10 w-10 shrink-0 !rounded-full" />
      <Skeleton className="h-4 w-1/3" />
    </div>
    <Skeleton className="h-4 w-11/12" />
    <Skeleton className="aspect-[4/5] w-full !rounded-2xl" />
    <div className="flex gap-4">
      <Skeleton className="h-6 w-6 !rounded-full" />
      <Skeleton className="h-6 w-6 !rounded-full" />
      <Skeleton className="h-6 w-6 !rounded-full" />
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
  <div className="flex gap-3 px-gutter py-3" aria-hidden="true">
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
  <Wrapper label="Loading profile" className="space-y-4 px-gutter py-6">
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
  <Wrapper label="Loading photos" className="grid grid-cols-3 gap-1.5 px-gutter">
    {Array.from({ length: count }, (_, index) => (
      <Skeleton key={index} className="aspect-square w-full !rounded-lg" />
    ))}
  </Wrapper>
);

/** The page frame used by every single-column page: centred column, card, top bar with back button and title. */
const PageFrame = ({ label, minHeight = "", children }) => (
  <div className="column md:py-4">
    <div role="status" aria-busy="true" aria-label={label} className={`column-card ${minHeight}`}>
      <div className="flex h-12 items-center gap-1 border-b border-line px-2.5" aria-hidden="true">
        <Skeleton className="h-9 w-9 !rounded-full" />
        <Skeleton className="h-4 w-28" />
      </div>
      {children}
    </div>
  </div>
);

const FieldSkeleton = ({ height = "h-12" }) => (
  <div className="space-y-1.5" aria-hidden="true">
    <Skeleton className="h-3.5 w-16" />
    <Skeleton className={`${height} w-full !rounded-[14px]`} />
  </div>
);

/** /edit-profile: photo row, the four profile fields, Save, then the password section. */
export const EditProfileSkeleton = () => (
  <PageFrame label="Loading edit profile" minHeight="pb-8">
    <div className="flex flex-col gap-8 px-gutter pt-6" aria-hidden="true">
      <div className="flex items-center gap-4">
        <Skeleton className="h-20 w-20 shrink-0 !rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-10 w-32 !rounded-full" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <FieldSkeleton />
        <FieldSkeleton height="h-[92px]" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-24 self-end !rounded-full" />
      </div>
      <div className="space-y-4 border-t border-line pt-6">
        <Skeleton className="h-6 w-40" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-24 self-end !rounded-full" />
      </div>
    </div>
  </PageFrame>
);

/** /create-post: who is posting, the caption lines, and the photo picker. */
export const CreatePostSkeleton = () => (
  <PageFrame label="Loading new post" minHeight="min-h-[60dvh]">
    <div className="space-y-4 px-gutter pt-5" aria-hidden="true">
      <div className="flex gap-3">
        <Skeleton className="h-10 w-10 shrink-0 !rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>
      <Skeleton className="h-24 w-full !rounded-2xl" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-11 w-28 !rounded-full" />
      </div>
    </div>
  </PageFrame>
);

export default Skeleton;
