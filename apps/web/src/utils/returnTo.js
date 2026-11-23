import { HOME_ROUTE, LOGIN_ROUTE, REGISTER_ROUTE } from "../consts";

const AUTH_PAGES = [LOGIN_ROUTE, REGISTER_ROUTE, "/forgot-password", "/reset-password"];

/** The page to open after logging in: where the user was, or the feed. */
export const getReturnPath = (location) => {
  const from = location?.state?.from;
  const pathname = typeof from?.pathname === "string" ? from.pathname : "";

  // Only in-app paths; never a protocol-relative or absolute URL
  if (!pathname.startsWith("/") || pathname.startsWith("//")) return HOME_ROUTE;
  if (AUTH_PAGES.includes(pathname)) return HOME_ROUTE;

  const search = typeof from.search === "string" ? from.search : "";
  const hash = typeof from.hash === "string" ? from.hash : "";
  return `${pathname}${search}${hash}`;
};

/** Navigation state that remembers where the user was. */
export const fromLocation = (location) => ({
  from: { pathname: location.pathname, search: location.search, hash: location.hash },
});
