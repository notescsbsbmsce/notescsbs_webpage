import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { cleanUiDashes } from "@/lib/public-rest";
import { ArrowRight, Bell, BookOpen, X } from "@/components/icons";
import { showLocalOsNotification } from "@/lib/push-notifications";

interface LiveToastItem {
  key: string;
  title: string;
  description: string;
  category: string;
  targetUrl?: string;
}

// Keep one socket subscription across React remounts and hot updates.
type Listener = { receive: (item: LiveToastItem) => void; refresh: (target?: "all" | "catalog") => void };
function createFeed() {
  const listeners = new Set<Listener>();
  let channel: ReturnType<typeof supabase.channel> | undefined;
  let cleanup: number | undefined;
  let healthy = false;
  let missed = false;
  const dispatch = (item: LiveToastItem) => listeners.forEach(l => l.receive(item));
  const refresh = (target: "all" | "catalog" = "all") => listeners.forEach(l => l.refresh(target));

  function subscribe() {
    return supabase
      .channel("live-student-alerts")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          refresh("all");
          if (payload.eventType !== "INSERT") return;
          const row = payload.new as {
            id: number;
            title: string;
            message: string;
            category?: string;
            target_url?: string | null;
          };
          dispatch({
            key: `notif-${row.id}`,
            title: cleanUiDashes(row.title),
            description: cleanUiDashes(row.message),
            category: row.category || "announcement",
            targetUrl: row.target_url || undefined,
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notices",
        },
        (payload) => {
          refresh("all");
          if (payload.eventType !== "INSERT") return;
          const row = payload.new as {
            id: number;
            title: string;
            description?: string | null;
            type?: string;
          };
          dispatch({
            key: `notice-${row.id}`,
            title: `${row.type || "Notice"}: ${cleanUiDashes(row.title)}`,
            description: cleanUiDashes(row.description) || "New notice posted on Notice Board.",
            category: row.type || "Notice",
            targetUrl: `/notices?notice=${row.id}`,
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "resources",
        },
        () => {
          refresh("catalog");
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "semester_syllabi",
        },
        () => {
          refresh("catalog");
        }
      )
      .subscribe(status => {
        healthy = status === "SUBSCRIBED";
        if (!healthy) missed = true;
        else if (missed) {
          missed = false;
          refresh("all");
        }
      });
  }

  function connect() {
    if (!navigator.onLine || document.hidden || !listeners.size) return;
    if (!channel) channel = subscribe();
    if (!healthy && missed) refresh();
  }

  // The SDK retries dropped connections. Keep visible lists current meanwhile.
  function poll() {
    if (!healthy && navigator.onLine && !document.hidden) {
      missed = true;
      connect();
    }
  }

  let interval: number | undefined;
  return (receive: Listener["receive"], refresh: Listener["refresh"]) => {
    const listener = { receive, refresh };
    listeners.add(listener);
    window.clearTimeout(cleanup);
    if (interval === undefined) {
      window.addEventListener("online", connect);
      document.addEventListener("visibilitychange", connect);
      interval = window.setInterval(poll, 60000);
      connect();
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size) return;
      // Avoid closing a connecting WebSocket during a short-lived unmount.
      cleanup = window.setTimeout(() => {
        window.removeEventListener("online", connect);
        document.removeEventListener("visibilitychange", connect);
        window.clearInterval(interval);
        interval = undefined;
        if (channel) void supabase.removeChannel(channel);
        channel = undefined;
        healthy = false;
      }, healthy ? 1000 : 15000);
    };
  };
}

const listen: ReturnType<typeof createFeed> = import.meta.hot?.data.listen ?? createFeed();
if (import.meta.hot) import.meta.hot.data.listen = listen;

export function LiveNotificationListener() {
  const [notifications, setNotifications] = useState<LiveToastItem[]>([]);
  const seenKeysRef = useRef<Set<string>>(new Set());
  const seenTitlesRef = useRef<Map<string, number>>(new Map());
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const pushItem = (item: LiveToastItem) => {
      if (seenKeysRef.current.has(item.key)) return;
      const normTitle = item.title.trim().toLowerCase();
      const lastSeen = seenTitlesRef.current.get(normTitle) || 0;
      if (Date.now() - lastSeen < 5000) return;

      seenKeysRef.current.add(item.key);
      seenTitlesRef.current.set(normTitle, Date.now());

      setNotifications((prev) => [...prev.slice(-2), item]);
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });

      void showLocalOsNotification({
        title: item.title,
        body: item.description,
        url: item.targetUrl || "/",
      });

      window.setTimeout(() => {
        setNotifications((prev) => prev.filter((n) => n.key !== item.key));
      }, 10000);
    };

    const refresh = (target: "all" | "catalog" = "all") => {
      if (target === "catalog") {
        void queryClient.invalidateQueries({ queryKey: ["subject"] });
        void queryClient.invalidateQueries({ queryKey: ["subjects"] });
        void queryClient.invalidateQueries({ queryKey: ["semester-syllabi"] });
        void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["notices"] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["semester-syllabi"] });
    };
    return listen((item) => {
      if (item.key.startsWith("notice-")) void queryClient.invalidateQueries({ queryKey: ["notices"] });
      pushItem(item);
    }, refresh);
  }, [queryClient]);

  const dismiss = (key: string) => {
    setNotifications((prev) => prev.filter((n) => n.key !== key));
  };

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-20 sm:top-24 right-3 sm:right-4 z-[100] flex flex-col gap-3 max-w-sm w-[calc(100vw-24px)] sm:w-full pointer-events-none">
      {notifications.map((notif) => (
        <div
          key={notif.key}
          className="relative pointer-events-auto animate-in slide-in-from-right-full fade-in duration-300 bg-card border border-border rounded-lg p-4 shadow-lg flex gap-3 items-start group hover:border-primary/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-md bg-primary/12 flex items-center justify-center shrink-0 border border-primary/25">
            {notif.category === "resource" ? (
              <BookOpen className="h-5 w-5 text-primary" />
            ) : (
              <Bell className="h-5 w-5 text-primary" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                {notif.category}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span className="text-[10px] font-semibold text-muted-foreground">Just now</span>
            </div>
            <p className="text-sm font-bold text-foreground leading-snug truncate">
              {notif.title}
            </p>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
              {notif.description}
            </p>
            {notif.targetUrl && notif.targetUrl.startsWith("/") && (
              <button
                type="button"
                onClick={() => {
                  dismiss(notif.key);
                  navigate(notif.targetUrl!);
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3 min-h-[34px] text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
              >
                <span>Open now</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => dismiss(notif.key)}
            aria-label="Dismiss notification"
            className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all min-h-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="absolute bottom-0 left-4 right-4 h-[2px] rounded-full overflow-hidden bg-muted">
            <div
              className="h-full bg-primary rounded-full"
              style={{ animation: "shrink-bar 10s linear forwards" }}
            />
          </div>
        </div>
      ))}

      <style>{`
        @keyframes shrink-bar {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
}
