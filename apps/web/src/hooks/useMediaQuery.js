import { useSyncExternalStore } from "react";

/** True while the media query matches, e.g. useMediaQuery("(min-width: 768px)"). */
export const useMediaQuery = (query) => {
  const subscribe = (notify) => {
    const list = window.matchMedia?.(query);
    list?.addEventListener?.("change", notify);
    return () => list?.removeEventListener?.("change", notify);
  };
  const getSnapshot = () => window.matchMedia?.(query).matches ?? false;
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
};
