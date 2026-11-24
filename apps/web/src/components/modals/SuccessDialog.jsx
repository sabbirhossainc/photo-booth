import { usePortal } from "../../hooks";
import { SuccessIcon } from "../../utils/svgs";
import ModalWrapper from "./ModalWrapper";

const SuccessDialog = ({ text }) => {
  const { close } = usePortal();
  return (
    <ModalWrapper>
      <div className="dialog">
        <div className="p-8 flex flex-col items-center">
          <div className="success-icon mb-6">
            <SuccessIcon />
          </div>
          <h3 className="text-xl font-semibold text-center mb-2">Success!</h3>
          <p className="text-gray-500 text-center mb-6">{text}</p>
          <button className="primary-button mb-3" onClick={close}>
            Continue
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default SuccessDialog;
