import { useState } from "react";

const Caption = ({ caption }) => {
  const [showFull, setShowFull] = useState(false);

  const captionLeading = caption?.slice(0, 20);
  const restCaption = caption?.slice(20);

  const toggleCaption = () => {
    setShowFull(!showFull);
  };

  if (!captionLeading) return null;

  return (
    <p className="text-sm">
      <span className="font-semibold">{captionLeading}</span>
      {!!restCaption && (
        <span className="caption-text">
          {showFull ? restCaption : restCaption.slice(0, 5)}
        </span>
      )}
      {!!restCaption && !showFull && (
        <span className="text-gray-500">... </span>
      )}
      <button className="text-gray-500 text-sm pl-1" onClick={toggleCaption}>
        {showFull ? "Show Less" : "Show More"}
      </button>
    </p>
  );
};

export default Caption;
