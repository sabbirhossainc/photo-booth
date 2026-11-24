import { Link } from "react-router-dom";
import { HOME_ROUTE } from "../consts";
import { ArrowIcon } from "../utils/svgs";

const NotFoundPage = () => {
  return (
    <div className="mx-auto flex flex-col justify-center items-center h-screen">
      <div className="text-4xl text-(--theam-color)">Not Found</div>
      <p>
        <Link
          to={HOME_ROUTE}
          className="inline-flex items-center gap-[2px] text-xl hover:text-(--theam-color)"
        >
          Go to home <ArrowIcon className="h-5 w-5 mt-[2px] -rotate-90"/>{" "}
        </Link>
      </p>
    </div>
  );
};

export default NotFoundPage;
