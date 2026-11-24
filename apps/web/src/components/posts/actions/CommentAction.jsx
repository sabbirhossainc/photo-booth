import { useNavigate } from "react-router-dom";
import { POST_DETAILS_ROUTE } from "../../../consts";

const CommentAction = ({ _id }) => {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate(!!_id && `${POST_DETAILS_ROUTE}/${_id}`)} className="cursor-pointer">
      <CommentIcon />
    </button>
  );
};

export default CommentAction;

const CommentIcon = () => {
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
        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
      />
    </svg>
  );
};
