import { useNavigate } from "react-router-dom";
import { usePortal } from "./index";
import { useEffect, useState } from "react";

export const useDialog = ({ trigger, destination, jsx }) => {
  const navigate = useNavigate();
  const { open } = usePortal();
  const [modalOpened, setModalOpened] = useState(false);

  useEffect(() => {
    if (trigger && !modalOpened) {
      open(jsx);
      setModalOpened(true);
      if (destination) {
        navigate(destination);
      }
    }
  }, [trigger, open, modalOpened, navigate, destination, jsx]);

  return null;
};
