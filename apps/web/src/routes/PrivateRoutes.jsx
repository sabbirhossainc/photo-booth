import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LOGIN_ROUTE } from "../consts";

const PrivateRoutes = () => {
  const { auth } = useAuth();

  return auth.accessToken ? <Outlet /> : <Navigate to={LOGIN_ROUTE} />;
};

export default PrivateRoutes;
