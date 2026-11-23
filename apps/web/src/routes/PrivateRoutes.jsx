import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { LOGIN_ROUTE } from "../consts";
import { fromLocation } from "../utils/returnTo";

/** Pages that need an account. Signed-out visitors go to login and come back afterwards. */
const PrivateRoutes = () => {
  const { auth } = useAuth();
  const location = useLocation();

  return auth.accessToken ? <Outlet /> : <Navigate to={LOGIN_ROUTE} replace state={fromLocation(location)} />;
};

export default PrivateRoutes;
