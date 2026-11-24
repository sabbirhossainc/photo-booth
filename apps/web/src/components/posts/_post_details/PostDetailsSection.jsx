import LeftSide from "./LeftSide";
import RightSide from "./RightSide";

const PostDetailsSection = () => {
  return (
    <div className="bg-white border rounded-sm overflow-hidden mb-8 mx-auto max-w-5xl">
      <div className="flex flex-col md:flex-row">
        <LeftSide />
        <RightSide />
      </div>
    </div>
  );
};

export default PostDetailsSection;
