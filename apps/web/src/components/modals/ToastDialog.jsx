import { useEffect } from "react";
import { usePortal } from "../../hooks";
import { Cross } from "../../utils/svgs";

const ToastDialog = ({ message = "No toast message", type = "" }) => {
  const { close } = usePortal();

  useEffect(() => {
    setTimeout(() => {
      close(false);
    }, 3000);
  }, [close]);

  let icon;

  switch (type) {
    case "success":
      icon = <Success />;
      break;
    case "error":
      icon = <Cross className="h-3 w-3 text-red-500 mr-1 mt-1" />;
      break;
    default:
      break;
  }

  return (
    <div className="absolute right-8 bottom-8" onClick={() => close(false)}>
      <div className="dialog" style={{ maxWidth: "300px" }}>
        <div className="p-4 inline-flex text-center items-center">
          {icon}
          <p className="text-sm font-medium">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default ToastDialog;

const Success = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 text-green-500 mr-3"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
};
