import { usePortalContext } from "../hooks/usePortalContext";
import { useCallback } from "react";

export const usePortal = () => {
  const { show, hide } = usePortalContext();

  const open = useCallback(
    (component) => {
      show(component);
    },
    [show]
  );

  const close = useCallback(() => {
    hide();
  }, [hide]);

  return { open, close };
};
