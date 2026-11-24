import { useState } from "react";
import { usePost } from "../../../../hooks";

const CaptionSection = () => {
  const { setNewPost } = usePost();
  const [text, setText] = useState("");

  const handleChange = (event) => {
    event.preventDefault();
    setText(event.target.value);
    setNewPost((prev) => ({ ...prev, caption: event.target.value }));
  };

  return (
    <div className="p-4 border-b flex-grow">
      <div className="mb-2">
        <p className="font-medium text-base mb-2">Caption Section</p>
        <textarea
          className="w-full caption-input border-0 outline-none text-sm"
          placeholder="Write a caption..."
          maxLength={2200}
          onChange={handleChange}
        ></textarea>
      </div>

      <div className="flex justify-between items-center">
        <button className="text-gray-400">
          <Emoji />
        </button>
        <span className="text-gray-400 text-xs">{text.length}/2,200</span>
      </div>
    </div>
  );
};

export default CaptionSection;

const Emoji = () => {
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
        d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
};
