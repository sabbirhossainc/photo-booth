import { Navigate, useLocation, useParams } from "react-router-dom";
import { POST_DETAILS_ROUTE } from "../consts";

/** /post-details/:id was the old address of a post; keep old shared links working. */
const LegacyPostRedirect = () => {
  const { id } = useParams();
  const { search, hash } = useLocation();
  return <Navigate to={`${POST_DETAILS_ROUTE}/${id}${search}${hash}`} replace />;
};

export default LegacyPostRedirect;
