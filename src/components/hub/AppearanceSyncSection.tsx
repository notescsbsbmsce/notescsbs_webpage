import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { clearPublicQueryCache } from "@/lib/query-cache";
import {
  EMAIL_SUBSCRIBED_EVENT,
  getLastSyncedAt,
  recordLastSyncedAt,
} from "@/lib/public-rest";
import { RefreshCw } from "@/components/icons";

export function AppearanceSyncSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => getLastSyncedAt());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const sync = () => setLastSyncedAt(getLastSyncedAt());
    window.addEventListener(EMAIL_SUBSCRIBED_EVENT, sync);
    return () => window.removeEventListener(EMAIL_SUBSCRIBED_EVENT, sync);
  }, []);

  const handleClearCacheAndSync = async () => {
    setSyncing(true);
    try {
      clearPublicQueryCache(queryClient);
      recordLastSyncedAt();
      setLastSyncedAt(Date.now());
      await queryClient.invalidateQueries();
      toast({
        title: "Refreshing NOTESCSBS",
        description: "Cleared local cache and fetching latest updates.",
      });
      window.setTimeout(() => {
        window.location.reload();
      }, 350);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section className="rounded-2xl bg-card border border-border/80 divide-y divide-border/70 overflow-hidden">
      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-sm text-foreground">Appearance</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Device, Light, or Dark mode.
          </p>
        </div>
        <ThemeToggle />
      </div>

      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-sm text-foreground">App Cache &amp; Sync</h2>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            v1.0.4
            {lastSyncedAt > 0
              ? ` · Synced ${new Date(lastSyncedAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : " · Auto-syncs on launch"}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleClearCacheAndSync}
          disabled={syncing}
          className="h-9 rounded-xl text-xs font-semibold gap-1.5 shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span>{syncing ? "Syncing..." : "Clear Cache"}</span>
        </Button>
      </div>
    </section>
  );
}
