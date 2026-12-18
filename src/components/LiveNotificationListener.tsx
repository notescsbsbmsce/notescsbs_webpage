import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowRight, Bell, BookOpen, X } from "@/components/icons";
import { showLocalOsNotification } from "@/lib/push-notifications";

interface LiveToastItem {
  key: string;
  title: string;
  description: string;
  category: string;
  targetUrl?: string;
}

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

    const channel = supabase
      .channel("live-student-alerts")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
        },
        (payload) => {
          const row = payload.new as {
            id: number;
            title: string;
            message: string;
            category?: string;
            target_url?: string | null;
          };
          pushItem({
            key: `notif-${row.id}`,
            title: row.title,
            description: row.message,
            category: row.category || "announcement",
            targetUrl: row.target_url || undefined,
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notices",
        },
        (payload) => {
          const row = payload.new as {
            id: number;
            title: string;
            description?: string | null;
            type?: string;
          };
          void queryClient.invalidateQueries({ queryKey: ["notices"] });
          pushItem({
            key: `notice-${row.id}`,
            title: `${row.type || "Notice"}: ${row.title}`,
            description: row.description || "New notice posted on Notice Board.",
            category: row.type || "Notice",
            targetUrl: `/notices?notice=${row.id}`,
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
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
          className="relative pointer-events-auto animate-in slide-in-from-right-full fade-in duration-500 bg-background/95 backdrop-blur-xl border border-border/80 rounded-2xl p-4 shadow-2xl shadow-black/20 flex gap-3 items-start group hover:border-primary/30 transition-all"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
            {notif.category === "resource" ? (
              <BookOpen className="h-5 w-5 text-primary" />
            ) : (
              <Bell className="h-5 w-5 text-primary animate-pulse" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[9px] font-black uppercase tracking-[0.15em] text-primary">
                {notif.category}
              </span>
              <span className="w-1 h-1 rounded-full bg-primary animate-pulse" />
              <span className="text-[9px] font-bold text-muted-foreground">Just now</span>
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
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline min-h-0"
              >
                Open Now
                <ArrowRight className="h-3 w-3" />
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
