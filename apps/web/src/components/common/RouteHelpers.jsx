import { Suspense } from "react";
import { ScrollRestoration } from "react-router-dom";
import { FeedSkeleton } from "../ui/Skeleton";

/** Shows a skeleton while a lazily loaded page downloads. */
export const Later = ({ children }) => <Suspense fallback={<FeedSkeleton count={1} />}>{children}</Suspense>;

/**
 * Everything that needs the router sits inside the root route, so the app can
 * use a data router (needed for view transitions and scroll restoration).
 */
export const Root = ({ children }) => (
  <>
    {children}
    {/* Going back to the feed returns to where the reader was */}
    <ScrollRestoration />
  </>
);
