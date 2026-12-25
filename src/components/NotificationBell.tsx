import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Bell, BookOpen, CheckCircle2, Info, Sparkles, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { fetchPublicNotices, fetchPublicNotifications, type AppNotification, type NoticeRecord } from "@/lib/public-rest";
import {
  getLastReadNotificationTime,
  getNotificationPermissionState,
  markAllNotificationsRead,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
  type NotificationPermissionState,
} from "@/lib/push-notifications";

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [isRequesting, setIsRequesting] = useState(false);
  const [lastReadMs, setLastReadMs] = useState<number>(() => getLastReadNotificationTime());
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: rawNotifications = [] } = useQuery<AppNotification[]>({
    queryKey: ["public-notifications"],
    queryFn: () => fetchPublicNotifications(20),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const { data: activeNotices = [], isFetched: noticesFetched } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 15 * 1000,
    enabled: open,
  });

  const notifications = useMemo(() => {
    if (!noticesFetched) return rawNotifications;
    const validIds = new Set(activeNotices.map((n) => String(n.id)));
    return rawNotifications.filter((n) => {
      const m = n.target_url?.match(/^\/notices\?notice=(\d+)$/);
      return !m || validIds.has(m[1]);
    });
  }, [rawNotifications, activeNotices, noticesFetched]);

  useEffect(() => {
    const syncPerm = () => {
      void refreshNativePermissionState().then(setPermission);
    };
    syncPerm();
    window.addEventListener("notescsbs:notif-perm-changed", syncPerm);
    return () => window.removeEventListener("notescsbs:notif-perm-changed", syncPerm);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onNativeBack = (e: Event) => {
      e.preventDefault();
      setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("notescsbs:native-back-intercept", onNativeBack);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("notescsbs:native-back-intercept", onNativeBack);
    };
  }, [open]);

  const unreadCount = useMemo(
    () =>
      notifications.filter((n) => new Date(n.created_at).getTime() > lastReadMs).length,
    [notifications, lastReadMs]
  );

  const handleMarkAllRead = () => {
    const now = Date.now();
    markAllNotificationsRead(now);
    setLastReadMs(now);
  };

  const handleEnablePermission = async () => {
    setIsRequesting(true);
    try {
      const next = await requestAndRegisterNotifications();
      setPermission(next);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleItemClick = (notif: AppNotification) => {
    handleMarkAllRead();
    setOpen(false);
    if (notif.target_url && notif.target_url.startsWith("/")) {
      navigate(notif.target_url);
    }
  };

  const formatTime = (iso: string) => {
    const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (diffMin < 1) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open notifications"
        title="Notifications"
        className="relative hover:bg-accent"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-black flex items-center justify-center leading-none shadow-sm">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[calc(4rem+env(safe-area-inset-top,0px))] sm:top-12 sm:w-96 z-50 rounded-lg border border-border bg-card text-card-foreground shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">Notifications</span>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="rounded border border-border bg-card px-2 py-1 text-[11px] font-semibold text-primary hover:border-primary/40"
                >
                  Mark read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted min-h-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Browser / App Push Permission Status */}
          <div className="px-4 py-3 border-b border-border bg-muted/10 flex items-center justify-between gap-3">
            {permission === "granted" ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Device &amp; web notifications active</span>
              </div>
            ) : permission === "denied" ? (
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-start gap-2 text-[11px] text-amber-600 dark:text-amber-400">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Alerts blocked. Enable notifications in app or browser settings.</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleEnablePermission}
                  disabled={isRequesting}
                  className="h-7 px-2.5 rounded-lg text-[10px] font-bold shrink-0"
                >
                  Retry
                </Button>
              </div>
            ) : permission === "default" ? (
              <>
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight">Enable Instant Alerts</p>
                  <p className="text-[11px] text-muted-foreground">Get notified when new notes drop</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleEnablePermission}
                  disabled={isRequesting}
                  className="h-8 px-3 rounded-xl text-[11px] font-bold shrink-0"
                >
                  {isRequesting ? "..." : "Allow"}
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <span>In-app live alerts active on this device</span>
              </div>
            )}
          </div>

          {/* Notification Feed */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-muted-foreground">
                No notifications yet. New notes &amp; circulars will appear here automatically.
              </div>
            ) : (
              notifications.map((notif) => {
                const isUnread = new Date(notif.created_at).getTime() > lastReadMs;
                return (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleItemClick(notif)}
                    className={`w-full text-left px-4 py-3 hover:bg-muted/40 transition-colors flex items-start gap-3 min-h-0 ${
                      isUnread ? "bg-primary/[0.04]" : ""
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        notif.category === "resource"
                          ? "bg-blue-500/10 text-blue-500"
                          : notif.category === "urgent"
                            ? "bg-red-500/10 text-red-500"
                            : notif.category === "exam"
                              ? "bg-amber-500/10 text-amber-500"
                              : "bg-primary/10 text-primary"
                      }`}
                    >
                      {notif.category === "resource" ? (
                        <BookOpen className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-black uppercase tracking-widest text-primary">
                          {notif.category}
                        </span>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {formatTime(notif.created_at)}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-foreground leading-snug mt-0.5 line-clamp-1">
                        {notif.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                    {isUnread && <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
