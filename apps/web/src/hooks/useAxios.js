import { api } from "../api";

/**
 * Returns the shared API client. Auth headers, token refresh and session
 * expiry are handled once by the interceptors installed in `src/api`, so
 * calling this hook from many components no longer stacks interceptors.
 */
const useAxios = () => {
  return { api };
};

export default useAxios;
