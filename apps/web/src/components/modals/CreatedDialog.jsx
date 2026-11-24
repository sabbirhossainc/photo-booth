import { useNavigate } from "react-router-dom";
import { SuccessIcon } from "../../utils/svgs";
import { HOME_ROUTE, LOGIN_ROUTE } from "../../consts";
import { usePortal } from "../../hooks";
import ModalWrapper from "./ModalWrapper";

const CreatedDialog = () => {
  const navigate = useNavigate();
  const { close } = usePortal();

  return (
    <ModalWrapper>
      <div className="dialog">
        <div className="p-8 flex flex-col items-center">
          <div className="success-icon mb-6">
            <SuccessIcon />
          </div>
          <h3 className="text-xl font-semibold text-center mb-2">
            Account Created
          </h3>
          <p className="text-gray-500 text-center mb-6">
            Your PhotoBooth account has been created successfully.
          </p>
          <button
            className="primary-button mb-3"
            onClick={() => {
              close();
              navigate(HOME_ROUTE);
            }}
          >
            Continue to Feed
          </button>
          <button
            className="secondary-button"
            onClick={() => {
              close();
              navigate(LOGIN_ROUTE);
            }}
          >
            Complete Your Profile
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default CreatedDialog;
