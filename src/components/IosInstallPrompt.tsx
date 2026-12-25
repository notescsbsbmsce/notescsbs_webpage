import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Check, Download, Plus, Share2, X } from "@/components/icons";
import { isStandaloneInstalledApp } from "@/lib/app-mode";

const DISMISS_KEY = "notescsbs_ios_install_dismissed_at";
const COOLDOWN_MS = 24 * 60 * 60 * 1000; // Re-show after 24h if still not installed

function getIosBrowserInfo(): { isIos: boolean; isChrome: boolean } {
  if (typeof window === "undefined") return { isIos: false, isChrome: false };
  if (Capacitor.isNativePlatform() || isStandaloneInstalledApp()) {
    return { isIos: false, isChrome: false };
  }
  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isChrome = /CriOS/i.test(ua);
  return { isIos, isChrome };
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const elapsed = Date.now() - parseInt(raw, 10);
    return Number.isFinite(elapsed) && elapsed < COOLDOWN_MS;
  } catch {
    return false;
  }
}

/**
 * Shows an iPhone/iPad app download notification bar with a prominent "Download" button.
 * Tapping "Download" opens a visual step-by-step guide to install the full-screen Notes CSBS
 * Study Companion app directly onto the Home Screen (no App Store required).
 */
export function IosInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isChrome, setIsChrome] = useState(false);

  useEffect(() => {
    const info = getIosBrowserInfo();
    if (!info.isIos || isDismissedRecently()) return;
    setIsChrome(info.isChrome);
    const timer = window.setTimeout(() => setVisible(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible && !guideOpen) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
    setVisible(false);
    setGuideOpen(false);
  };

  return (
    <>
      {visible && (
        <div
          role="region"
          aria-label="Download Notes CSBS app for iPhone"
          className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+4.75rem)] left-3 right-3 z-50 mx-auto max-w-md rounded-2xl border border-border bg-card/95 backdrop-blur-md p-3.5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white p-1.5 shadow-sm">
              <BrandLogo className="h-full w-full" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-foreground leading-tight truncate">
                Notes CSBS App
              </p>
              <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                Get the full-screen app on your iPhone.
              </p>
            </div>

            <Button
              type="button"
              size="sm"
              onClick={() => setGuideOpen(true)}
              className="h-9 shrink-0 rounded-lg px-3.5 text-xs font-semibold gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </Button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss download notification"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl border border-border bg-background p-5">
          <DialogHeader className="text-left space-y-2">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-white p-1.5">
                <BrandLogo className="h-full w-full" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold leading-tight">
                  Install Notes CSBS
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  3 quick taps · Free · Zero login
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <ol className="space-y-3 py-2">
            <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Share2 className="h-4 w-4" />
              </span>
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-foreground">1. Tap the Share button</p>
                <p className="text-muted-foreground">
                  {isChrome
                    ? "Located at the top-right inside the Chrome address bar."
                    : "Located at the bottom center of Safari (square with arrow up)."}
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Plus className="h-4 w-4" />
              </span>
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-foreground">2. Tap “Add to Home Screen”</p>
                <p className="text-muted-foreground">
                  Scroll down the share sheet until you see it.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Check className="h-4 w-4" />
              </span>
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-foreground">3. Tap “Add” to finish</p>
                <p className="text-muted-foreground">
                  Open the Notes CSBS icon on your Home Screen to launch the full-screen app.
                </p>
              </div>
            </li>
          </ol>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              onClick={handleDismiss}
              className="flex-1 h-10 rounded-lg text-xs font-semibold"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
