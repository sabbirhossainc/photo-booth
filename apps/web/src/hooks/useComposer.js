import { useContext } from "react";
import { ComposerContext } from "../providers/ComposerContext";

/** { openComposer() }: open the new-post composer (asks signed-out visitors to log in first). */
export const useComposer = () => useContext(ComposerContext);
