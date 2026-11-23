import { useContext } from "react";
import { ThemeContext } from "../theme/ThemeContext";

/** { preference: "system" | "light" | "dark", resolved: "light" | "dark", setPreference } */
export const useTheme = () => useContext(ThemeContext);
