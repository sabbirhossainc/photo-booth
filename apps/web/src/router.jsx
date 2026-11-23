import { lazy } from "react";
import { Outlet, Route, createBrowserRouter, createRoutesFromElements } from "react-router-dom";
import { Later, Root } from "./components/common/RouteHelpers";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";

import ProfilePage from "./pages/ProfilePage";
import LoginPage from "./pages/LoginPage";
import RegistrationPage from "./pages/RegistrationPage";
import NotificationPage from "./pages/NotificationPage";
import PostDetailsPage from "./pages/PostDetailsPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

import PrivateRoutes from "./routes/PrivateRoutes";
import { CreatePostSkeleton, EditProfileSkeleton } from "./components/ui/Skeleton";
import LegacyPostRedirect from "./routes/LegacyPostRedirect";
import AppShell from "./components/shell/AppShell";
import {
  FORGOT_PASSWORD_ROUTE,
  HOME_ROUTE,
  LEGACY_POST_DETAILS_ROUTE,
  LOGIN_ROUTE,
  NOTIFICATION_ROUTE,
  POST_CREATE_ROUTE,
  POST_DETAILS_ROUTE,
  PROFILE_EDIT_ROUTE,
  PROFILE_ROUTE,
  REGISTER_ROUTE,
  RESET_PASSWORD_ROUTE,
} from "./consts";

// Rarely used pages load on demand, keeping the first download small
const PostCreatePage = lazy(() => import("./pages/PostCreatePage"));
const ProfileEditPage = lazy(() => import("./pages/ProfileEditPage"));


const appRoutes = (wrap = (outlet) => outlet) => (
  <Route element={<Root>{wrap(<Outlet />)}</Root>}>
    <Route element={<AppShell />}>
      {/* Public: anyone can read these, so they can be shared and indexed */}
      <Route index element={<HomePage />} path={HOME_ROUTE} />
      <Route element={<PostDetailsPage />} path={`${POST_DETAILS_ROUTE}/:id`} />
      <Route element={<LegacyPostRedirect />} path={`${LEGACY_POST_DETAILS_ROUTE}/:id`} />
      <Route element={<ProfilePage />} path={`${PROFILE_ROUTE}/:id`} />

      {/* Needs an account */}
      <Route element={<PrivateRoutes />}>
        <Route element={<NotificationPage />} path={NOTIFICATION_ROUTE} />
        <Route
          element={
            <Later fallback={<CreatePostSkeleton />}>
              <PostCreatePage />
            </Later>
          }
          path={POST_CREATE_ROUTE}
        />
        <Route
          element={
            <Later fallback={<EditProfileSkeleton />}>
              <ProfileEditPage />
            </Later>
          }
          path={PROFILE_EDIT_ROUTE}
        />
      </Route>
    </Route>
    <Route element={<LoginPage />} path={LOGIN_ROUTE} />
    <Route element={<RegistrationPage />} path={REGISTER_ROUTE} />
    <Route element={<ForgotPasswordPage />} path={FORGOT_PASSWORD_ROUTE} />
    <Route element={<ResetPasswordPage />} path={RESET_PASSWORD_ROUTE} />
    <Route element={<NotFoundPage />} path="*" />
  </Route>
);

/** @param {(outlet: import("react").ReactNode) => import("react").ReactNode} wrap - Providers around the pages */
export const createAppRouter = (wrap) => createBrowserRouter(createRoutesFromElements(appRoutes(wrap)));
