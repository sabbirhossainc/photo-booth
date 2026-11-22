import { useState } from "react";
import { useAxios, useDialog, usePost } from "../../../hooks";
import { handleComment } from "../../../utils/handler/commentHandler";
import ToastDialog from "../../modals/ToastDialog";

const AddComment = ({ _id }) => {
  const { state, dispatch } = usePost();
  const { api } = useAxios();

  const [text, setText] = useState("");

  const postComment = async (event) => {
    event.stopPropagation();
    if (event.key !== "Enter") return;

    // Ignore empty or whitespace-only comments; nothing is sent
    const trimmed = text.trim();
    if (!trimmed) return;

    await handleComment({ text: trimmed }, api, dispatch, _id);
    setText("");
  };

  useDialog({
    trigger: state?.error,
    destination: null,
    jsx: <ToastDialog message={state?.error} type="error" />,
  });

  useDialog({
    trigger: state?.success,
    destination: null,
    jsx: <ToastDialog message={state?.success} type="success" />,
  });

  return (
    <div className="px-3 mt-2 flex justify-between items-center">
      <input
        type="text"
        placeholder="Add a comment..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => postComment(e)}
        className="text-sm w-full outline-none"
      />
      <ArrowIcon />
    </div>
  );
};

export default AddComment;

const ArrowIcon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24" 
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6 stroke-zinc-600 lucide lucide-send-horizontal-icon lucide-send-horizontal"
    >
      <path d="M3.714 3.048a.498.498 0 0 0-.683.627l2.843 7.627a2 2 0 0 1 0 1.396l-2.842 7.627a.498.498 0 0 0 .682.627l18-8.5a.5.5 0 0 0 0-.904z" />
      <path d="M6 12h16" />
    </svg>
  );
};
