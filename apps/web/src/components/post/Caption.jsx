import { useState } from "react";

const LIMIT = 220;

/** Post text. Long captions fold behind "more"; line breaks are kept. */
const Caption = ({ caption, className = "" }) => {
  const [open, setOpen] = useState(false);
  const text = caption?.trim();
  if (!text) return null;

  const long = text.length > LIMIT;
  const shown = long && !open ? `${text.slice(0, LIMIT).trimEnd()}…` : text;

  return (
    <p className={`whitespace-pre-wrap break-words text-[15px] leading-snug ${className}`}>
      {shown}
      {long && (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="ml-1 text-muted hover:text-fg"
        >
          {open ? "less" : "more"}
        </button>
      )}
    </p>
  );
};

export default Caption;
