import axios from "axios";
import { installAuthInterceptors } from "./authInterceptors";

const baseURL = `${import.meta.env.VITE_SERVER_BASE_URL}`;

export const api = axios.create({ baseURL });

/**
 * Bridge between the axios interceptors (installed once, below) and React
 * state. AuthProvider fills these in on its first render, before any child
 * component can send a request.
 */
export const session = {
  getAuth: () => null,
  onTokens: () => {},
  onSessionEnd: () => {},
};

installAuthInterceptors(api, {
  getAuth: () => session.getAuth(),
  // Plain axios, not `api`, so a failing refresh is never itself intercepted
  refreshRequest: (refreshToken) => axios.post(`${baseURL}/auth/refresh-token`, { refreshToken }),
  onTokens: (data) => session.onTokens(data),
  onSessionEnd: () => session.onSessionEnd(),
});
