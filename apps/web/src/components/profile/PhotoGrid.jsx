import { Link } from "react-router-dom";
// import { useProfile } from "../../hooks";
// import { POST_DETAILS_ROUTE } from "../../consts";
import Articles from "../../assets/articles/post-1.jpg";

const PhotoGrid = () => {
  // const { state, dispatch } = useProfile();

  return (
    <div className="grid grid-cols-3 gap-1">
      {/* <!-- Grid Item 1 --> */}
      <Link to={"POST_DETAILS_ROUTE"}>
        <div className="relative">
          <img src={Articles} alt="Post" className="w-full grid-image" />
        </div>
      </Link>
    </div>
  );
};

export default PhotoGrid;
