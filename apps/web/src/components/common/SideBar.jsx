import { Link, NavLink } from "react-router-dom";
import PhotoBoothLogo2 from "../../assets/logo.svg";
import {
  HOME_ROUTE,
  NOTIFICATION_ROUTE,
  POST_CREATE_ROUTE,
  PROFILE_ROUTE,
} from "../../consts";
import { useAuth } from "../../hooks/index";
import Logout from "../auth/Logout";
import { constuctImgUrl } from "../../helpers/constuctImgUrl";

const SideBar = () => { 
  const { auth } = useAuth();
  const avatarURL = constuctImgUrl(auth?.user?.avatar);

  return (
    <aside className="hidden floating-navbar bg-white border px-6 py-2 md:flex flex-col">
      <Link
        to={HOME_ROUTE}
        className="flex gap-2 items-center font-medium py-4 mb-8"
      >
        <img
          src={PhotoBoothLogo2}
          alt="PhotoBooth"
          className="h-6 object-contain"
        />
        <h2 className="text-lg">Photo Booth</h2>
      </Link>

      <ul className="space-y-8 flex-1">
        <li>
          <NavLink
            to={HOME_ROUTE}
            end
            className={({ isActive }) =>
              `flex flex-row items-center gap-2 ${
                isActive ? "text-(--theam-color)" : "text-zinc-800"
              }`
            }
          >
            <HomeIcon />
            <span className="text-sm">Home</span>
          </NavLink>
        </li>

        <li>
          <NavLink
            to={NOTIFICATION_ROUTE}
            className={({ isActive }) =>
              `flex flex-row items-center gap-2  ${
                isActive ? "text-(--theam-color)" : "text-zinc-800"
              }`
            }
          >
            <Notification />
            <span className="text-xs">Notifications</span>
          </NavLink>
        </li>
        <li>
          <NavLink
            to={POST_CREATE_ROUTE}
            className={({ isActive }) =>
              `flex flex-row items-center gap-2  ${
                isActive ? "text-(--theam-color)" : "text-zinc-800"
              }`
            }
          >
            <Create />
            <span className="text-xs">Create</span>
          </NavLink>
        </li>

        <li>
          <NavLink
            to={`${PROFILE_ROUTE}/${auth?.user?._id}`}
            className={({ isActive }) =>
              `flex flex-row items-center gap-2  ${
                isActive ? "text-(--theam-color)" : "text-zinc-800"
              }`
            }
          >
            <ProfileIcon />
            <span className="text-xs">Profile</span>
          </NavLink>
        </li>
      </ul>

      <div className="flex justify-between">
        <NavLink to={`${PROFILE_ROUTE}/${auth?.user?._id}`}>
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-300">
              <img
                src={avatarURL}
                alt="User avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="ml-2">
              <span className="font-semibold text-sm">{auth?.user?.name}</span>
              <p className="text-xs text-gray-500  leading-0">
                {auth?.user?.email}
              </p>
            </div>
          </div>
        </NavLink>

        <Logout />
      </div>
    </aside>
  );
};

export default SideBar;

const HomeIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
      />
    </svg>
  );
};

const Notification = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
      />
    </svg>
  );
};

const Create = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M12 4v16m8-8H4"
      />
    </svg>
  );
};

const ProfileIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="lucide lucide-user-icon lucide-user"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
};
