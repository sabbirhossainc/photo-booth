import { Link } from "react-router-dom";
import { POST_DETAILS_ROUTE } from "../../../consts";
import { constuctImgUrl } from "../../../helpers/constuctImgUrl";

const PostImage = ({ image, _id }) => {
  const postImg = constuctImgUrl(image);

  return (
    <div className="relative">
      <Link to={`${POST_DETAILS_ROUTE}/${_id}`}>
        <img
          src={postImg}
          alt="Post image"
          className="w-full object-cover max-h-[1000px]"
        />
      </Link>
    </div>
  );
};

export default PostImage;
