import { useState } from "react";
import { POST_DETAILS_ROUTE } from "../../../consts";
import { useDialog } from "../../../hooks";
import ToastDialog from "../../modals/ToastDialog";

const ShareAction = ({ _id }) => {
  const [copied, setCopied] = useState(null);
  const [error, setError] = useState(null);
  const handleShare = (event) => {
    event.stopPropagation();
    const postLink = `${window.location.host}${POST_DETAILS_ROUTE}/${_id}`;
    navigator.clipboard
      .writeText(postLink)
      .then(() => {
        setCopied("Copied to clipboard!");
      })
      .catch((err) => {
        setError("Failed to copy!");
        console.log("🚀 ~ handleShare ~ err:", err);
      });
  };

  useDialog({
    trigger: error,
    destination: null,
    jsx: <ToastDialog message={error} type="error" />,
  });
  
  useDialog({
    trigger: copied,
    destination: null,
    jsx: <ToastDialog message={copied} type="success" />,
  });

  return (
    <button onClick={handleShare} className="cursor-pointer">
      <ShareIcon />
    </button>
  );
};

export default ShareAction;

const ShareIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-6 w-6 stroke-zinc-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
      />
    </svg>
  );
};
