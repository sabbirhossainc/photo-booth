import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";

import ProfilePage from "./pages/ProfilePage";
import ProfileEditPage from "./pages/ProfileEditPage";

import LoginPage from "./pages/LoginPage";
import RegistrationPage from "./pages/RegistrationPage";
import NotificationPage from "./pages/NotificationPage";

import PostDetailsPage from "./pages/PostDetailsPage";
import PostCreatePage from "./pages/PostCreatePage";

import PrivateRoutes from "./routes/PrivateRoutes";
import SideBarRoutes from "./routes/SideBarRoutes";
import {
  HOME_ROUTE,
  LOGIN_ROUTE,
  NOTIFICATION_ROUTE,
  POST_CREATE_ROUTE,
  POST_DETAILS_ROUTE,
  PROFILE_EDIT_ROUTE,
  PROFILE_ROUTE,
  REGISTER_ROUTE,
} from "./consts";

function App() {
  return (
    <Routes>
      <Route element={<SideBarRoutes />}>
        <Route element={<PrivateRoutes />}>
          <Route element={<ProfilePage />} path={`${PROFILE_ROUTE}/:id`} />
          <Route element={<NotificationPage />} path={NOTIFICATION_ROUTE} />
          <Route element={<PostCreatePage />} path={POST_CREATE_ROUTE} />
          <Route element={<ProfileEditPage />} path={PROFILE_EDIT_ROUTE} />
          <Route
            element={<PostDetailsPage />}
            path={`${POST_DETAILS_ROUTE}/:id`}
          />
        </Route>
        <Route element={<HomePage />} path={HOME_ROUTE} exact />
      </Route>
      <Route element={<LoginPage />} path={LOGIN_ROUTE} />
      <Route element={<RegistrationPage />} path={REGISTER_ROUTE} />
      <Route element={<NotFoundPage />} path="*" />
    </Routes>
  );
}

export default App;
