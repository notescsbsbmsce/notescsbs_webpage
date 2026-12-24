import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

try {
  const storedTheme = localStorage.getItem("theme");
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? true;
  const isDark =
    storedTheme === "dark" ? true : storedTheme === "light" ? false : systemDark;
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  const bridge = (
    window as unknown as {
      NotesCsbsNative?: { setSystemBarTheme?: (dark: boolean) => void };
    }
  ).NotesCsbsNative;
  bridge?.setSystemBarTheme?.(isDark);
} catch {
  // Ignore startup theme pre-sync issues
}

createRoot(document.getElementById("root")!).render(<App />);
