import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { ToastContext } from "./ToastContext";

const DURATION = { success: 3000, info: 3500, error: 6000 }; // errors stay long enough to read
const MAX_VISIBLE = 4;

let nextId = 0;

const ICONS = {
  success: (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-danger" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v5m0 3.5h.01M10.3 3.9L2.4 17.6A2 2 0 004.1 20.6h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
    </svg>
  ),
  info: null,
};

/**
 * One toast system for the whole app.
 *
 * - Toasts queue and stack; a new one never replaces another.
 * - A toast with the same `key` (default: its message) that is already showing
 *   is not added again; its timer restarts, so one failure raised from several
 *   places is seen once.
 * - Each closes itself (errors after longer) and can be dismissed.
 */
const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  // The ref is the source of truth so show() can de-duplicate and schedule
  // synchronously; state only drives rendering.
  const listRef = useRef([]);
  const timers = useRef(new Map());

  const commit = useCallback((next) => {
    listRef.current = next;
    setToasts(next);
  }, []);

  const dismiss = useCallback(
    (id) => {
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      commit(listRef.current.filter((toast) => toast.id !== id));
    },
    [commit]
  );

  const schedule = useCallback(
    (id, duration) => {
      clearTimeout(timers.current.get(id));
      timers.current.set(id, setTimeout(() => dismiss(id), duration));
    },
    [dismiss]
  );

  const show = useCallback(
    (type, message, options = {}) => {
      if (!message) return null;
      const key = options.key ?? `${type}:${message}`;
      const duration = options.duration ?? DURATION[type] ?? DURATION.info;

      const existing = listRef.current.find((toast) => toast.key === key);
      if (existing) {
        schedule(existing.id, duration); // same event again: keep one toast, restart its timer
        return key;
      }

      const id = ++nextId;
      commit([...listRef.current, { id, key, type, message }].slice(-MAX_VISIBLE));
      schedule(id, duration);
      return key;
    },
    [commit, schedule]
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => clearTimeout(timer));
  }, []);

  const api = useMemo(
    () => ({
      success: (message, options) => show("success", message, options),
      error: (message, options) => show("error", message, options),
      info: (message, options) => show("info", message, options),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4"
        style={{ bottom: "calc(var(--tabbar-height) + env(safe-area-inset-bottom) + 12px)" }}
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <m.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
              role={toast.type === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-medium text-fg shadow-pop"
            >
              {ICONS[toast.type]}
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="tap -mr-2 h-8 w-8 min-h-0 min-w-0 text-muted"
                aria-label="Dismiss message"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export default ToastProvider;
