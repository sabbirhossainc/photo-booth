import { Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import SideBar from "../components/common/SideBar";
import ProfileProvider from "../providers/ProfileProvider";

const SideBarRoutes = () => {
  const { auth } = useAuth();

  return auth.accessToken ? (
    <ProfileProvider>
      <SideBar />
      <div className="main-container">
        <Outlet />
      </div>
    </ProfileProvider>
  ) : (
    <Outlet />
  );
};

export default SideBarRoutes;
