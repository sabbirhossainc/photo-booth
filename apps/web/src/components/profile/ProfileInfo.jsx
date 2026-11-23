import { Link, useParams } from "react-router-dom";
import { useAuth, useProfile } from "../../hooks";
import { PROFILE_EDIT_ROUTE } from "../../consts";

const ProfileInfo = () => {
  const { state } = useProfile();
  const { auth } = useAuth();
  const { id } = useParams();

  const isMe = auth?.user?._id === id;

  return (
    <div className="md:w-2/3">
      <div className="flex flex-col sm:flex-row items-center sm:items-start mb-4">
        <h2 className="text-xl font-normal mb-4 sm:mb-0 sm:mr-4">
          {state?.user?.name}
        </h2>
      </div>
      <div className="flex space-x-2" hidden={!isMe}>
        <Link
          to={PROFILE_EDIT_ROUTE}
          className="bg-gray-100 px-4 py-1.5 rounded-md text-sm font-medium"
        >
          Edit profile
        </Link>
      </div>

      <div className="flex justify-center sm:justify-start space-x-8 mb-4 mt-2">
        <div>
          <span className="font-semibold">{state?.posts?.length ?? 0}</span>{" "}
          {state?.posts?.length === 1 ? "post" : "posts"}
        </div>
      </div>

      <div className="text-sm">
        <p>{state?.user?.bio}</p>
        <p className="text-blue-900">
          <Link
            to={state?.user?.website}
            target="_blank"
            className="flex items-center"
          >
            <LinkIcon />
            {state?.user?.email}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ProfileInfo;

const LinkIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-3 w-3 mr-1"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
      />
    </svg>
  );
};
