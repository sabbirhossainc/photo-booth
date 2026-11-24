import { useEffect, useRef } from "react";
import axios from "axios";
import { api } from "../api";
import { useAuth } from "./useAuth";
import { saveToLocalStorage } from "../helpers/localStorage";
import { useNavigate } from "react-router-dom";

const useAxios = () => {
  const { auth, setAuth } = useAuth();
  const authRef = useRef(auth);
  const navigate = useNavigate();

  useEffect(() => {
    authRef.current = auth;
  }, [auth]);

  useEffect(() => {
    const requestIntercept = api.interceptors.request.use(
      (config) => {
        const accessToken = authRef.current?.accessToken;
        if (accessToken) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    const responseIntercept = api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (
          (error.response?.status === 401 || error.response?.status === 400) &&
          !originalRequest._retry
        ) {
          originalRequest._retry = true;

          try {
            const prevRefreshToken = authRef.current?.refreshToken;
            const response = await axios.post(
              `${import.meta.env.VITE_SERVER_BASE_URL}/auth/refresh-token`,
              { refreshToken: prevRefreshToken }
            );

            const { accessToken, refreshToken, user } = response.data;

            const newAuth = { accessToken, refreshToken, user };
            setAuth(newAuth);
            saveToLocalStorage("auth:cred", newAuth);

            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return axios(originalRequest);
          } catch (refreshError) {
            // Optional: redirect to login or clear auth
            return Promise.reject(refreshError);
          }
        }
        if (error.response?.status === 403 || error.response?.status === 401) {
          // logout user or redirect
          setAuth(null);
          localStorage.clear("auth:cred");
          navigate("/login"); //if using react-router
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.request.eject(requestIntercept);
      api.interceptors.response.eject(responseIntercept);
    };
  }, [setAuth, navigate]); // remove auth from dependency

  // useEffect(() => {
  //   // Add a request interceptor
  //   const requestIntercept = api.interceptors.request.use(
  //     (config) => {
  //       const accessToken = auth?.accessToken;
  //       if (accessToken) {
  //         config.headers.Authorization = `Bearer ${accessToken}`;
  //       }
  //       return config;
  //     },
  //     (error) => Promise.reject(error)
  //   );

  //   // Add a response interceptor
  //   const responseIntercept = api.interceptors.response.use(
  //     (response) => response,
  //     async (error) => {
  //       const originalRequest = error.config;

  //       // If the error status is 401 and there is no originalRequest._retry flag,
  //       // it means the token has expired and we need to refresh it
  //       if (
  //         (error.response.status === 401 || error.response.status === 400) &&
  //         !originalRequest._retry
  //       ) {
  //         originalRequest._retry = true;

  //         const prevRefreshToken = auth?.refreshToken;
  //         const response = await axios.post(
  //           `${import.meta.env.VITE_SERVER_BASE_URL}/auth/refresh-token`,
  //           { refreshToken: prevRefreshToken }
  //         );
  //         const { accessToken, refreshToken } = response.data;
  //         // console.log(`🚀 ~ New Token: ${accessToken}`);
  //         // console.log("🚀 ~ refreshToken:", refreshToken);
  //         setAuth(response.data);
  //         saveToLocalStorage("auth:cred", response.data);
  //         // Retry the original request with the new token
  //         originalRequest.headers.Authorization = `Bearer ${accessToken}`;
  //         return axios(originalRequest);
  //       }

  //       if (error.response?.status === 403 || error.response?.status === 401) {
  //         // logout user or redirect
  //         setAuth(null);
  //         localStorage.clear("auth:cred");
  //         navigate("/login"); //if using react-router
  //       }

  //       return Promise.reject(error);
  //     }
  //   );

  //   // save to localstorage
  //   saveToLocalStorage("auth:cred", auth);
  //   return () => {
  //     api.interceptors.request.eject(requestIntercept);
  //     api.interceptors.response.eject(responseIntercept);
  //   };
  // }, [auth.accessToken, auth, setAuth, navigate]);

  return { api };
};

export default useAxios;
