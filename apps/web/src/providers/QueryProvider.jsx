import { useEffect, useRef, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../lib/queryClient";
import { useAuth } from "../hooks/useAuth";

/**
 * Server-state cache for the whole app. Whenever the signed-in user changes
 * (log in, log out, session expiry, switching accounts) everything cached is
 * dropped, so one account's data, including `likedByMe`, is never shown to
 * another.
 *
 * Pass `client` to inject one (tests).
 */
const QueryProvider = ({ children, client }) => {
  const [queryClient] = useState(() => client ?? createQueryClient());
  const { auth } = useAuth();
  const userId = auth?.user?._id ?? null;

  const previous = useRef(userId);
  useEffect(() => {
    if (previous.current !== userId) {
      queryClient.clear();
      previous.current = userId;
    }
  }, [userId, queryClient]);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

export default QueryProvider;
