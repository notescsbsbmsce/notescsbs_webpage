import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { isAppCompanionMode } from "@/lib/app-mode";
import { Info } from "@/components/icons";

/**
 * Honest offline connectivity indicator backed by @capacitor/network on native
 * Android and browser online/offline events on web.
 */
export function OfflineBanner() {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    let removeListener: (() => Promise<void>) | undefined;
    if (Capacitor.isNativePlatform()) {
      void import("@capacitor/network")
        .then(async ({ Network }) => {
          const status = await Network.getStatus();
          setOffline(!status.connected);
          const handle = await Network.addListener("networkStatusChange", (next) => {
            setOffline(!next.connected);
          });
          removeListener = () => handle.remove();
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      void removeListener?.();
    };
  }, []);

  if (!offline || !isAppCompanionMode()) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-border bg-secondary px-4 py-2 text-xs text-secondary-foreground"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-2">
        <Info className="h-3.5 w-3.5 text-primary shrink-0" />
        <span>Offline: showing cached catalog, saved items, and local downloads.</span>
      </div>
    </div>
  );
}
