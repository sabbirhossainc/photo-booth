import { useContext } from "react";
import { AuthPromptContext } from "../providers/AuthPromptContext";

/** { requireAuth(message?) -> boolean }: true when signed in, otherwise opens the login prompt. */
export const useRequireAuth = () => useContext(AuthPromptContext);
