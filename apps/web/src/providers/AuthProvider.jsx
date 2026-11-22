import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { AuthContext } from "../contexts";
import { getFromLocalStorage, saveToLocalStorage } from "../helpers/localStorage";
import { session } from "../api";
import { LOGIN_ROUTE } from "../consts";

const AUTH_KEY = "auth:cred";

const AuthProvider = ({ children }) => {
  const [auth, setAuthState] = useState(() => getFromLocalStorage(AUTH_KEY) ?? {});
  const navigate = useNavigate();

  // The interceptors read the session synchronously, so keep a ref that is
  // updated immediately rather than after React re-renders.
  const authRef = useRef(auth);

  // Same API as useState's setter: accepts a value or an updater function.
  const setAuth = useCallback((next) => {
    const value = typeof next === "function" ? next(authRef.current) : next;
    authRef.current = value ?? {};
    setAuthState(authRef.current);
  }, []);

  // Wire the shared API client to this provider. Assigned during render so
  // it is in place before any child component sends its first request.
  session.getAuth = () => authRef.current;
  session.onTokens = ({ accessToken, refreshToken, user }) => {
    const updated = { ...authRef.current, accessToken, refreshToken, user: user ?? authRef.current?.user };
    saveToLocalStorage(AUTH_KEY, updated);
    setAuth(updated);
  };
  session.onSessionEnd = () => {
    // Remove only our session; leave any other stored data alone
    localStorage.removeItem(AUTH_KEY);
    setAuth({});
    navigate(LOGIN_ROUTE);
  };

  return <AuthContext.Provider value={{ auth, setAuth }}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
