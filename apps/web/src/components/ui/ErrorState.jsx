/** Inline message with a Retry button: shown instead of a blank page or a redirect when loading fails. */
const ErrorState = ({ title = "Something went wrong", message, onRetry, retrying = false }) => (
  <div role="alert" className="flex flex-col items-center gap-3 px-6 py-16 text-center">
    <h2 className="text-lg font-bold">{title}</h2>
    {message && <p className="max-w-sm text-sm text-muted">{message}</p>}
    {onRetry && (
      <button type="button" className="btn btn-primary" onClick={onRetry} disabled={retrying} aria-busy={retrying}>
        {retrying ? "Trying again…" : "Try again"}
      </button>
    )}
  </div>
);

export default ErrorState;
