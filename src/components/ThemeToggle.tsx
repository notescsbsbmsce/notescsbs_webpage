import { Monitor, Moon, Sun } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

type ThemeMode = "system" | "light" | "dark";

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyThemeMode(mode: ThemeMode) {
  const isDark = mode === "system" ? getSystemPrefersDark() : mode === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const stored = localStorage.getItem("theme");
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }
    } catch {
      // ignore storage access issues
    }
    return "system";
  });

  useEffect(() => {
    applyThemeMode(mode);

    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (mode === "system") {
        applyThemeMode("system");
      }
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [mode]);

  const cycleTheme = () => {
    const order: ThemeMode[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    setMode(next);
    try {
      if (next === "system") {
        localStorage.removeItem("theme");
      } else {
        localStorage.setItem("theme", next);
      }
    } catch {
      // ignore storage errors
    }
  };

  const label =
    mode === "system"
      ? `Theme: Device (${getSystemPrefersDark() ? "Dark" : "Light"})`
      : mode === "light"
        ? "Theme: Light"
        : "Theme: Dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={cycleTheme}
      title={`${label} — click to switch`}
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
