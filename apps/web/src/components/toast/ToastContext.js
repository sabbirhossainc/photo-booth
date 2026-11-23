import { createContext } from "react";

// Safe default so a component rendered without the provider (tests, stories) does not crash
const noop = () => null;

export const ToastContext = createContext({ success: noop, error: noop, info: noop });
