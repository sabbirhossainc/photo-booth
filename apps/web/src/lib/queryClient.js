import { QueryClient } from "@tanstack/react-query";

/** Retry only what can plausibly succeed later: network failures and 5xx. */
export const shouldRetry = (failureCount, error) => {
  if (failureCount >= 2) return false;
  const status = error?.response?.status;
  return !status || status >= 500;
};

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Cached data shows instantly and is refreshed quietly in the background
        staleTime: 30_000,
        gcTime: 10 * 60_000,
        refetchOnWindowFocus: false,
        retry: shouldRetry,
      },
      mutations: { retry: 0 },
    },
  });
