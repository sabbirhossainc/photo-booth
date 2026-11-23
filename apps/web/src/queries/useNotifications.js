import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { keys } from "../lib/queryKeys";
import { getErrorMessage } from "../utils/getErrorMessage";
import { POSTS_NOTIFICATION_ENDPOINT, READ_ALL_NOTIFICATIONS_ENDPOINT } from "../consts";

export const useNotifications = () => {
  const { auth } = useAuth();
  return useQuery({
    queryKey: keys.notifications(auth?.user?._id),
    queryFn: async () => (await api.get(POSTS_NOTIFICATION_ENDPOINT)).data,
    enabled: Boolean(auth?.accessToken),
    staleTime: 0, // always look for new ones when the page opens
  });
};

/** Mark every notification as read; the navigation badge clears at once. */
export const useMarkAllRead = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { auth } = useAuth();
  const userId = auth?.user?._id;

  return useMutation({
    mutationKey: ["notifications", "read-all"],
    mutationFn: () => api.post(READ_ALL_NOTIFICATIONS_ENDPOINT),
    onMutate: () => {
      queryClient.setQueryData(keys.unreadCount(userId), 0);
    },
    onError: (error) => {
      queryClient.invalidateQueries({ queryKey: keys.unreadCount(userId) });
      toast.error(getErrorMessage(error, "Couldn't mark your notifications as read."));
    },
  });
};
