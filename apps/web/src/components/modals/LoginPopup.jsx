import { useNavigate } from "react-router-dom";
import { LOGIN_ROUTE } from "../../consts";
import { usePortal } from "../../hooks";
import ModalWrapper from "./ModalWrapper";

const LoginPopup = () => {
  const navigate = useNavigate();
  const { close } = usePortal();
  return (
    <ModalWrapper>
      <div className="dialog">
        <div className="p-8 flex flex-col items-center">
          <div
            className="success-icon mb-6"
            style={{ backgroundColor: "#0095f6" }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-10 w-10 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                stroke-width="2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-center mb-2">
            Login Required!
          </h3>
          <p className="text-gray-500 text-center mb-6">
            Please Login to see the PostsFeed
          </p>
          <button
            className="primary-button"
            onClick={() => {
              close();
              navigate(LOGIN_ROUTE);
            }}
          >
            Login
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default LoginPopup;
