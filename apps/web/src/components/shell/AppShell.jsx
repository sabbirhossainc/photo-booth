import { Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { NavRail, PhoneTopBar, TabBar } from "./SignedInNav";
import TopBar from "./TopBar";

/**
 * Frame around every page that shows the app's navigation.
 *
 * - Signed in: icon rail on wide screens, top bar plus bottom tab bar on phones.
 * - Signed out: a slim top bar with Log in and Sign up.
 *
 * The skip link is the first focusable element, so keyboard users can jump
 * past the navigation.
 */
const AppShell = () => {
  const { auth } = useAuth();
  const signedIn = Boolean(auth?.accessToken);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-surface"
      >
        Skip to content
      </a>

      {signedIn ? (
        <>
          <NavRail />
          <PhoneTopBar />
        </>
      ) : (
        <TopBar />
      )}

      <main id="main" tabIndex={-1} className={signedIn ? "shell-main outline-none" : "outline-none"}>
        <Outlet />
      </main>

      {signedIn && <TabBar />}
    </>
  );
};

export default AppShell;
