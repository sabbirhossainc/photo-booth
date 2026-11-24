import { Link } from "react-router-dom";
import { constuctImgUrl } from "../../../helpers/constuctImgUrl";

const Like = ({ like }) => {
  const likeImg = constuctImgUrl(like?.avatar);
  return (
    <Link to={"#"}>
      <img src={likeImg} alt="User avatar" className="w-6 h-6 rounded-full" />
    </Link>
  );
};

export default Like;
