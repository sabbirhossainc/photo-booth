import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import Avatar from "../components/post/Avatar";
import ErrorState from "../components/ui/ErrorState";
import { RepliesSkeleton } from "../components/ui/Skeleton";
import { useMarkAllRead, useNotifications } from "../queries/useNotifications";
import Seo from "../seo/Seo";
import { getErrorMessage } from "../utils/getErrorMessage";
import { fullTime, timeAgo } from "../utils/timeAgo";
import { targetOf } from "../utils/notificationTarget";

const TEXT = { like: "liked your post", comment: "replied to your post", poke: "poked you" };

const NotificationRow = ({ notification, unread }) => (
  <m.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}>
    <Link
      to={targetOf(notification)}
      viewTransition
      className="flex items-center gap-3 border-b border-line px-gutter py-3 hover:bg-surface-2"
      aria-label={`${notification.fromUser?.name ?? "Someone"} ${TEXT[notification.type] ?? "interacted with you"}${unread ? ", unread" : ""}`}
    >
      <Avatar user={notification.fromUser} />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug">
          <span className="font-semibold">{notification.fromUser?.name ?? "Someone"}</span> {TEXT[notification.type] ?? "interacted with you"}
        </p>
        <time dateTime={notification.createdAt} title={fullTime(notification.createdAt)} className="text-sm text-muted">
          {timeAgo(notification.createdAt)}
        </time>
      </div>
      {unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />}
    </Link>
  </m.li>
);

/**
 * Notifications. Unread ones are marked when the page opens; they are marked
 * read on the server straight away (so the navigation badge clears), but keep
 * their dot while you are looking at them so you can see what is new.
 */
const NotificationPage = () => {
  const { data, isPending, isError, error, refetch, isRefetching } = useNotifications();
  const { mutate: markAllRead } = useMarkAllRead();
  const [fresh, setFresh] = useState(null); // ids that were unread when the page opened

  useEffect(() => {
    if (!data || fresh !== null) return;
    const ids = new Set(data.filter((notification) => !notification.isRead).map((notification) => notification._id));
    setFresh(ids);
    if (ids.size > 0) markAllRead();
  }, [data, fresh, markAllRead]);

  const clearDots = () => {
    setFresh(new Set());
    markAllRead();
  };

  return (
    <div className="column md:py-4">
      <Seo title="Notifications" noindex />
      <div className="column-card min-h-[70dvh]">
        <div className="sticky top-14 z-20 flex h-12 items-center justify-between border-b border-line bg-surface/90 px-gutter backdrop-blur md:top-0 md:rounded-t-[var(--radius-card)]">
          <h1 className="text-base font-bold">Notifications</h1>
          {fresh && fresh.size > 0 && (
            <button type="button" onClick={clearDots} className="text-sm font-semibold text-accent-ink hover:underline">
              Mark all as read
            </button>
          )}
        </div>

        {isPending && <RepliesSkeleton count={5} />}

        {isError && <ErrorState title="Couldn't load notifications" message={getErrorMessage(error)} onRetry={refetch} retrying={isRefetching} />}

        {data && data.length === 0 && <p className="px-gutter py-16 text-center text-sm text-muted">No notifications yet. Likes and replies will show up here.</p>}

        {data && data.length > 0 && (
          <ul aria-label="Notifications">
            <AnimatePresence initial={false}>
              {data.map((notification) => (
                <NotificationRow key={notification._id} notification={notification} unread={Boolean(fresh?.has(notification._id))} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
};

export default NotificationPage;
