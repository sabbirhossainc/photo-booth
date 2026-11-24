import { constuctImgUrl } from "../../../helpers/constuctImgUrl";
import { usePost } from "../../../hooks";

const LeftSide = () => {
  const { state } = usePost();
  const { image } = state?.post || {};

  const postImg = constuctImgUrl(image);

  return (
    <div className="w-full md:w-1/2 bg-black flex items-center">
      <img src={postImg} alt="Post image" className="w-full post-image" />
    </div>
  );
};

export default LeftSide;
