import { createContext } from "react";

// Without the provider (isolated tests) an action is treated as allowed
export const AuthPromptContext = createContext({ requireAuth: () => true });
