// Error codes the API uses for 401 responses on a request that carried a
// token which can never work again (as opposed to TOKEN_EXPIRED, which a
// refresh fixes).
const DEAD_SESSION_CODES = ["INVALID_TOKEN", "USER_NOT_FOUND", "AUTH_FAILED"];

/**
 * Install auth handling on an axios instance. Call this exactly once.
 *
 * - Attaches the current access token to every request.
 * - Refreshes only when a request fails with 401 + code TOKEN_EXPIRED, then
 *   retries that request once.
 * - Concurrent expiries share a single refresh request.
 * - When the refresh fails (or the token is unusable), ends the session once.
 *
 * Dependencies are injected so this module has no imports and is easy to test.
 *
 * @param {import("axios").AxiosInstance} api
 * @param {Object} deps
 * @param {() => ({accessToken?: string, refreshToken?: string} | null)} deps.getAuth - Latest session, read synchronously
 * @param {(refreshToken: string) => Promise<{data: Object}>} deps.refreshRequest - Calls the refresh endpoint (must NOT go through `api`)
 * @param {(data: Object) => void} deps.onTokens - Store the new session returned by the refresh endpoint
 * @param {() => void} deps.onSessionEnd - Clear the session and send the user to log in
 * @returns {() => void} Function that removes the interceptors
 */
export const installAuthInterceptors = (api, { getAuth, refreshRequest, onTokens, onSessionEnd }) => {
  let refreshPromise = null;

  const refreshOnce = () => {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const refreshToken = getAuth()?.refreshToken;
        if (!refreshToken) throw new Error("No refresh token");
        const { data } = await refreshRequest(refreshToken);
        onTokens(data);
        return data;
      })()
        .catch((error) => {
          // One failed refresh ends the session once, however many requests waited on it
          onSessionEnd();
          throw error;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }
    return refreshPromise;
  };

  const requestId = api.interceptors.request.use((config) => {
    const accessToken = getAuth()?.accessToken;
    if (accessToken) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  const responseId = api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error.config;
      const status = error.response?.status;
      const code = error.response?.data?.code;
      const sentToken = Boolean(original?.headers?.Authorization);

      // Expired access token: refresh once (shared), then retry this request once
      if (status === 401 && code === "TOKEN_EXPIRED" && original && !original._retry) {
        original._retry = true;
        await refreshOnce(); // rejects (and has ended the session) if the refresh fails
        return api(original); // the request interceptor attaches the new token
      }

      // A token that can never work again: end the session instead of
      // leaving the user on pages that will keep failing
      if (status === 401 && sentToken && DEAD_SESSION_CODES.includes(code)) {
        onSessionEnd();
      }

      return Promise.reject(error);
    }
  );

  return () => {
    api.interceptors.request.eject(requestId);
    api.interceptors.response.eject(responseId);
  };
};
