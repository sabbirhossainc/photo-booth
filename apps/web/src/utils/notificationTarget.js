import { POST_DETAILS_ROUTE, PROFILE_ROUTE } from "../consts";

/** Where a notification leads: the post it is about, or the person who poked you. */
export const targetOf = (notification) =>
  notification.postId ? `${POST_DETAILS_ROUTE}/${notification.postId}` : `${PROFILE_ROUTE}/${notification.fromUserId}`;
