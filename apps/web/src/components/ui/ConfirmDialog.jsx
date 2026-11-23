import Dialog from "./Dialog";

/**
 * "Are you sure?" for deleting things. The confirm button gets focus first so
 * Enter confirms, and Escape or Cancel keeps everything as it was.
 *
 * `onConfirm` may return a promise; the dialog closes right away so the user is
 * never held up (the action itself updates the page optimistically).
 */
const ConfirmDialog = ({ open, onOpenChange, title, description, confirmLabel = "Delete", onConfirm, danger = true }) => (
  <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description} size="sm">
    <div className="flex flex-col gap-2 px-gutter pt-2 pb-5 md:flex-row-reverse">
      <button
        type="button"
        data-autofocus
        className={`btn btn-block ${danger ? "btn-primary !bg-danger !border-danger !text-white" : "btn-primary"}`}
        onClick={() => {
          onOpenChange(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn btn-block" onClick={() => onOpenChange(false)}>
        Cancel
      </button>
    </div>
  </Dialog>
);

export default ConfirmDialog;
