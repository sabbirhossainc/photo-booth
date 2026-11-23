import { forwardRef, useId, useState } from "react";

/**
 * Labelled text input with an error message wired up for assistive tech.
 * Works with react-hook-form's `register()` (it passes a ref and handlers).
 * With `type="password"` it adds a Show/Hide button.
 */
const TextField = forwardRef(function TextField({ label, error, hint, type = "text", className = "", ...input }, ref) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const message = error?.message ?? (typeof error === "string" ? error : "");

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          ref={ref}
          id={id}
          type={isPassword && shown ? "text" : type}
          aria-invalid={message ? "true" : undefined}
          aria-describedby={message ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`input ${isPassword ? "pr-16" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-pressed={shown}
            className="absolute inset-y-0 right-0 flex min-w-14 items-center justify-center rounded-r-[14px] px-3 text-sm font-semibold text-muted hover:text-fg"
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {message ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-danger">
          {message}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
});

export default TextField;
