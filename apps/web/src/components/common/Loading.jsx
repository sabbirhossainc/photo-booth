import { Loader } from "../../utils/svgs";

const Loading = ({ text }) => {
  return (
    <div className="container use-backdrop">
      <div className="h-svh flex flex-col items-center justify-center gap-y-2">
        <Loader />
        <div> {text}</div>
      </div>
    </div>
  );
};

export default Loading;
