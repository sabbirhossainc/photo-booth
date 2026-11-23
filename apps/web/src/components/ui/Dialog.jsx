import * as RadixDialog from "@radix-ui/react-dialog";
import { useRef } from "react";
import { AnimatePresence, m, useDragControls } from "motion/react";
import { useMediaQuery } from "../../hooks/useMediaQuery";

const SPRING = { type: "spring", stiffness: 420, damping: 38 };

/**
 * Modal dialog. On phones it is a bottom sheet that can be dragged down by its
 * handle; on wide screens it is a centred dialog.
 *
 * Radix provides what a hand-built modal usually misses: focus moves in, stays
 * inside, returns to the opener on close, Escape closes, the page behind is
 * inert and scroll-locked, and the ARIA wiring is right.
 *
 * @param {Object} props
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {string} props.title - Always required for screen readers; `hideTitle` hides it visually
 * @param {string} [props.description]
 * @param {boolean} [props.hideTitle]
 * @param {"sm" | "md" | "lg"} [props.size] - Max width on wide screens
 */
const Dialog = ({ open, onOpenChange, title, description, hideTitle = false, size = "md", children }) => {
  const isWide = useMediaQuery("(min-width: 768px)");
  const dragControls = useDragControls();

  // Radix only restores focus to its own <Dialog.Trigger>. This dialog is
  // controlled from anywhere (a nav button, a menu item), so remember whatever
  // had focus at the moment of opening. Read during render on purpose: by the
  // time effects run, Radix has already moved focus into the dialog.
  const opener = useRef(null);
  const wasOpen = useRef(false);
  if (open && !wasOpen.current && typeof document !== "undefined") opener.current = document.activeElement;
  wasOpen.current = open;

  const maxWidth = { sm: "md:max-w-sm", md: "md:max-w-lg", lg: "md:max-w-2xl" }[size];

  const motionProps = isWide
    ? {
        initial: { opacity: 0, scale: 0.96, y: 8 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.97, y: 4 },
        transition: { duration: 0.18, ease: "easeOut" },
      }
    : {
        initial: { y: "100%" },
        animate: { y: 0 },
        exit: { y: "100%" },
        transition: SPRING,
        drag: "y",
        dragControls,
        dragListener: false, // only the handle starts a drag, so inner content can scroll
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.5 },
        onDragEnd: (_event, info) => {
          if (info.offset.y > 100 || info.velocity.y > 600) onOpenChange(false);
        },
      };

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild forceMount>
              <m.div
                className="fixed inset-0 z-50 bg-[var(--overlay)]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </RadixDialog.Overlay>

            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
              <RadixDialog.Content
                asChild
                forceMount
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  const target = opener.current;
                  if (target && document.contains(target)) target.focus();
                }}
                onOpenAutoFocus={(event) => {
                  // Land on the first field or control, not on the drag handle
                  const root = event.currentTarget;
                  const first = root?.querySelector?.("[data-autofocus], input, textarea, select");
                  if (first) {
                    event.preventDefault();
                    first.focus();
                  }
                }}
              >
                <m.div
                  {...motionProps}
                  className={`pointer-events-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface text-fg shadow-pop md:max-h-[88dvh] md:rounded-3xl ${maxWidth}`}
                  style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
                >
                  {!isWide && (
                    <div
                      className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1"
                      onPointerDown={(event) => dragControls.start(event)}
                      aria-hidden="true"
                    >
                      <span className="h-1.5 w-10 rounded-full bg-line" />
                    </div>
                  )}

                  <RadixDialog.Title className={hideTitle ? "sr-only" : "px-gutter pt-3 pb-1 text-lg font-bold md:pt-5"}>
                    {title}
                  </RadixDialog.Title>
                  {description ? (
                    <RadixDialog.Description className="px-gutter pb-2 text-sm text-muted">{description}</RadixDialog.Description>
                  ) : (
                    <RadixDialog.Description className="sr-only">{title}</RadixDialog.Description>
                  )}

                  <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
                </m.div>
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
};

export default Dialog;
