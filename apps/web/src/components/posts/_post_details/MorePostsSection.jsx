import { usePost } from "../../../hooks";
import Image1 from "../../../assets/articles/post-2.jpg";
import { Link } from "react-router-dom";

const MorePostsSection = () => {
  const { state } = usePost();
  const { user } = state?.post || {};

  return (
    <div className="mb-8 mx-auto max-w-5xl">
      <h2 className="text-sm text-gray-500 font-normal mb-4">
        More posts from{" "}
        <span className="font-semibold text-black">{user?.name}</span>
      </h2>

      <div className="grid grid-cols-3 gap-1">
        <Link to={"#"}>
          <div className="relative">
            <img src={Image1} alt="Grid image" className="w-full grid-image" />
          </div>
        </Link>
      </div>
    </div>
  );
};

export default MorePostsSection;
