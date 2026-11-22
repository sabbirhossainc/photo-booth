import { useState } from "react";
import { useAuth, useAxios, usePost } from "../../../../hooks";
import { handleComment } from "../../../../utils/handler/commentHandler";
import { constuctImgUrl } from "../../../../helpers/constuctImgUrl";

const PostDetailsAddComment = ({ _id }) => {
  const { dispatch } = usePost();
  const { api } = useAxios();
  const { auth } = useAuth();

  const [text, setText] = useState("");
  const avatarURL = constuctImgUrl(auth?.user?.avatar);

  const postComment = async (event) => {
    event.stopPropagation();
    if (event.key !== "Enter") return;

    // Ignore empty or whitespace-only comments; nothing is sent
    const trimmed = text.trim();
    if (!trimmed) return;

    await handleComment({ text: trimmed }, api, dispatch, _id);
    setText("");
  };

  return (
    <div className="p-3 flex items-center">
      <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-300 mr-2">
        <img
          src={avatarURL}
          alt="User avatar"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="flex-1 flex items-center justify-between">
        <input
          type="text"
          placeholder="Add a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => postComment(e)}
          className="text-sm w-full outline-none"
        />
        <CommentEmoticon />
      </div>
    </div>
  );
};

export default PostDetailsAddComment;

const CommentEmoticon = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 text-gray-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
};
