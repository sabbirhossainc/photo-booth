import { useCallback, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthPromptContext } from "./AuthPromptContext";
import { useAuth } from "../hooks/useAuth";
import Dialog from "../components/ui/Dialog";
import { LOGIN_ROUTE, REGISTER_ROUTE } from "../consts";
import { fromLocation } from "../utils/returnTo";

/**
 * Gate for actions that need an account (like, comment, create).
 *
 *   const { requireAuth } = useRequireAuth();
 *   if (!requireAuth("Log in to like posts.")) return;
 *
 * Signed in: returns true and nothing happens. Signed out: opens a prompt and
 * returns false. Choosing Log in or Sign up remembers the current page, and the
 * login flow returns the user to it afterwards (see utils/returnTo.js).
 */
const AuthPromptProvider = ({ children }) => {
  const { auth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [reason, setReason] = useState(null); // null = closed
  const signedIn = Boolean(auth?.accessToken);

  const requireAuth = useCallback(
    (message = "Log in to take part.") => {
      if (signedIn) return true;
      setReason(message);
      return false;
    },
    [signedIn]
  );

  const go = (route) => {
    setReason(null);
    navigate(route, { state: fromLocation(location) });
  };

  const value = useMemo(() => ({ requireAuth }), [requireAuth]);

  return (
    <AuthPromptContext.Provider value={value}>
      {children}
      <Dialog
        open={reason !== null}
        onOpenChange={(open) => !open && setReason(null)}
        title="Log in to continue"
        description={reason ?? ""}
        size="sm"
      >
        <div className="flex flex-col gap-2 px-gutter pt-2 pb-5">
          <button type="button" data-autofocus className="btn btn-primary btn-block" onClick={() => go(LOGIN_ROUTE)}>
            Log in
          </button>
          <button type="button" className="btn btn-block" onClick={() => go(REGISTER_ROUTE)}>
            Create an account
          </button>
        </div>
      </Dialog>
    </AuthPromptContext.Provider>
  );
};

export default AuthPromptProvider;
