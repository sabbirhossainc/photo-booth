import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "./useAuth";
import { keys } from "../lib/queryKeys";
import { UNREAD_COUNT_ENDPOINT } from "../consts";

/** Number of unread notifications for the signed-in user; refreshed every minute and when the tab regains focus. */
export const useUnreadCount = () => {
  const { auth } = useAuth();
  const userId = auth?.user?._id;

  const { data } = useQuery({
    queryKey: keys.unreadCount(userId),
    queryFn: async () => (await api.get(UNREAD_COUNT_ENDPOINT)).data.count,
    enabled: Boolean(auth?.accessToken),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  });

  return data ?? 0;
};
