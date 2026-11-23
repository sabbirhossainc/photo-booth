import { useContext } from "react";
import { ToastContext } from "../components/toast/ToastContext";

/** toast.success(message, { key?, duration? }), toast.error(...), toast.info(...) */
export const useToast = () => useContext(ToastContext);
