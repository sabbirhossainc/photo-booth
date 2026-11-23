import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";
import { api } from "../api";
import { LOGIN_ROUTE, LOGOUT_ENDPOINT } from "../consts";

/**
 * Log out: revoke the refresh token on the server (best effort, so an offline
 * logout still works), clear only our stored session, and go to the login page.
 */
export const useLogout = () => {
  const navigate = useNavigate();
  const { auth, setAuth } = useAuth();

  return useCallback(async () => {
    try {
      await api.post(LOGOUT_ENDPOINT, { refreshToken: auth?.refreshToken }, { timeout: 5000 });
    } catch (error) {
      console.warn("Logout request failed; clearing the local session anyway.", error?.message);
    }
    localStorage.removeItem("auth:cred");
    setAuth({});
    navigate(LOGIN_ROUTE);
  }, [auth?.refreshToken, navigate, setAuth]);
};
