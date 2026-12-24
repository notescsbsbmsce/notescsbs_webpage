import { Monitor, Moon, Sun } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

type ThemeMode = "system" | "light" | "dark";
const THEME_EVENT = "notescsbs:theme-changed";

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // ignore storage access issues
  }
  return "system";
}

function applyThemeMode(mode: ThemeMode) {
  const isDark = mode === "system" ? getSystemPrefersDark() : mode === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", isDark ? "#000000" : "#F7F8FA");
  }
  try {
    const bridge = (
      window as unknown as {
        NotesCsbsNative?: { setSystemBarTheme?: (dark: boolean) => void };
      }
    ).NotesCsbsNative;
    bridge?.setSystemBarTheme?.(isDark);
  } catch {
    // Ignore outside Android WebView
  }
}

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const [mode, setMode] = useState<ThemeMode>(readStoredTheme);

  useEffect(() => {
    applyThemeMode(mode);

    const handleSync = () => {
      const next = readStoredTheme();
      setMode(next);
      applyThemeMode(next);
    };

    window.addEventListener(THEME_EVENT, handleSync);
    window.addEventListener("storage", handleSync);

    if (typeof window === "undefined" || !window.matchMedia) {
      return () => {
        window.removeEventListener(THEME_EVENT, handleSync);
        window.removeEventListener("storage", handleSync);
      };
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (mode === "system") {
        applyThemeMode("system");
      }
    };
    media.addEventListener("change", handleChange);
    return () => {
      media.removeEventListener("change", handleChange);
      window.removeEventListener(THEME_EVENT, handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, [mode]);

  const resolvedDark =
    mode === "system" ? getSystemPrefersDark() : mode === "dark";

  const handleToggle = () => {
    let next: ThemeMode;
    if (compact) {
      // Instant 1-tap Light <-> Dark toggle in the compact app top bar
      next = resolvedDark ? "light" : "dark";
    } else {
      const order: ThemeMode[] = ["system", "light", "dark"];
      next = order[(order.indexOf(mode) + 1) % order.length];
    }

    setMode(next);
    applyThemeMode(next);
    try {
      if (next === "system") {
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("theme", next);
      }
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const label = compact
    ? resolvedDark
      ? "Switch to Light Mode"
      : "Switch to Dark OLED Mode"
    : mode === "system"
      ? `Theme: Device (${getSystemPrefersDark() ? "Dark" : "Light"})`
      : mode === "light"
        ? "Theme: Light"
        : "Theme: Dark";

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={label}
        aria-label={label}
        className="flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-muted transition-colors"
      >
        {resolvedDark ? (
          <Sun className="h-[18px] w-[18px]" />
        ) : (
          <Moon className="h-[18px] w-[18px]" />
        )}
        <span className="sr-only">{label}</span>
      </button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggle}
      title={`${label} (tap to switch)`}
      aria-label={label}
      className="relative overflow-hidden transition-all duration-300 hover:bg-accent"
    >
      {mode === "system" ? (
        <Monitor className="h-5 w-5" />
      ) : mode === "light" ? (
        <Sun className="h-5 w-5" />
      ) : (
        <Moon className="h-5 w-5" />
      )}
      <span className="sr-only">{label}</span>
    </Button>
  );
}
