import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Skeleton } from "@/components/ui/skeleton";
import { NoticeDetailDialog } from "@/components/notices/NoticeDetailDialog";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import {
  fetchPublicNotices,
  fetchPublicNotifications,
  type AppNotification,
  type NoticeRecord,
} from "@/lib/public-rest";
import { getStudentProfile } from "@/lib/app-profile";
import { isAppCompanionMode } from "@/lib/app-mode";
import {
  getLastReadNotificationTime,
  markAllNotificationsRead,
} from "@/lib/push-notifications";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Bell, RefreshCw } from "@/components/icons";

type NoticeScope = "semester" | "all" | "unread";

function formatShortRelative(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const diffDays = Math.floor((Date.now() - ts) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Screen 14 - Notifications and Academic Updates.
 * Combines real Resource updates (public.notifications) and College updates (public.notices),
 * with Mark all read, pull-to-refresh, and silent background sync (no clunky Refresh button row).
 */
const NoticeBoard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const appMode = isAppCompanionMode();
  const profile = getStudentProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(null);
  const [scope, setScope] = useState<NoticeScope>(
    profile.activeSemesterOrder ? "semester" : "all"
  );
  const [lastReadMs, setLastReadMs] = useState<number>(() => getLastReadNotificationTime());

  useEffect(() => {
    const syncRead = () => setLastReadMs(getLastReadNotificationTime());
    window.addEventListener("notescsbs:notif-read-changed", syncRead);
    return () => window.removeEventListener("notescsbs:notif-read-changed", syncRead);
  }, []);

  const {
    data: notices = [],
    isLoading: loadingNotices,
    isFetching: fetchingNotices,
    error: noticeError,
    refetch: refetchNotices,
  } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 2 * 60 * 1000,
  });

  const {
    data: notifications = [],
    isLoading: loadingAlerts,
    isFetching: fetchingAlerts,
    refetch: refetchAlerts,
  } = useQuery<AppNotification[]>({
    queryKey: ["public-notifications"],
    queryFn: () => fetchPublicNotifications(25),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 45 * 1000,
  });

  const { pullDistance, isPullRefreshing } = usePullToRefresh({
    onRefresh: () => Promise.all([refetchNotices(), refetchAlerts()]),
  });

  const noticeIdSet = useMemo(
    () => new Set(notices.map((n) => String(n.id))),
    [notices]
  );
  const noticesResolved = !loadingNotices && !fetchingNotices && !noticeError;

  useEffect(() => {
    const noticeId = searchParams.get("notice");
    if (!noticeId) return;
    const match = notices.find((n) => String(n.id) === noticeId);
    if (match) {
      setSelectedNotice(match);
      const next = new URLSearchParams(searchParams);
      next.delete("notice");
      setSearchParams(next, { replace: true });
      return;
    }
    if (noticesResolved) {
      const next = new URLSearchParams(searchParams);
      next.delete("notice");
      setSearchParams(next, { replace: true });
      toast({
        title: "Notice unavailable",
        description: "This notice or timetable has been removed.",
      });
    }
  }, [notices, noticesResolved, searchParams, setSearchParams, toast]);

  const semToken = profile.activeSemesterOrder
    ? new RegExp(`sem(ester)?\\s*${profile.activeSemesterOrder}\\b`, "i")
    : null;

  const filteredAlerts = useMemo(() => {
    return notifications.filter((item) => {
      const linkedNotice = item.target_url?.match(/^\/notices\?notice=(\d+)$/);
      if (linkedNotice && !loadingNotices && !noticeError && !noticeIdSet.has(linkedNotice[1])) {
        return false;
      }
      const ts = new Date(item.created_at).getTime();
      if (scope === "unread" && ts <= lastReadMs) return false;
      if (scope === "semester" && semToken) {
        const hay = `${item.title} ${item.message}`;
        return semToken.test(hay) || item.category === "exam" || item.category === "urgent";
      }
      return true;
    });
  }, [notifications, scope, lastReadMs, semToken, loadingNotices, noticeError, noticeIdSet]);

  const filteredNotices = useMemo(() => {
    return notices.filter((n) => {
      const ts = new Date(n.created_at).getTime();
      if (scope === "unread" && ts <= lastReadMs) return false;
      if (scope === "semester" && semToken) {
        const hay = `${n.title} ${n.description || ""} ${n.type}`;
        return semToken.test(hay) || n.type.toLowerCase() === "time table";
      }
      return true;
    });
  }, [notices, scope, lastReadMs, semToken]);

  const handleMarkAllRead = () => {
    const now = Date.now();
    markAllNotificationsRead(now);
    setLastReadMs(now);
  };

  const showSync = fetchingNotices || fetchingAlerts || isPullRefreshing;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Notices & Updates · NOTESCSBS"
        description="Stay updated with new lecture resources, timetables, syllabi, and circulars."
        canonicalPath="/notices"
      />

      {appMode ? (
        <header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-medium text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Activity</span>
            </button>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              {showSync ? (
                <>
                  <RefreshCw className="h-3 w-3 animate-spin text-primary" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span>Auto-synced</span>
                </>
              )}
            </div>
          </div>
        </header>
      ) : (
        <Header />
      )}

      <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 space-y-5">
        {/* Pull-to-refresh feedback */}
        {(pullDistance > 0 || isPullRefreshing) && (
          <div
            className="flex items-center justify-center transition-all duration-150 overflow-hidden"
            style={{ height: isPullRefreshing ? 36 : Math.min(44, pullDistance * 0.65) }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-semibold text-muted-foreground">
              <RefreshCw
                className={`h-3 w-3 text-primary ${isPullRefreshing ? "animate-spin" : ""}`}
              />
              <span>
                {isPullRefreshing ? "Updating..." : pullDistance >= 60 ? "Release" : "Pull down"}
              </span>
            </div>
          </div>
        )}

        {/* Heading + Mark all read */}
        <header className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[28px] font-bold tracking-tight leading-tight">
              Notices
            </h1>
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              Mark all read
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Academic updates and new resources. Pull down to check instantly.
          </p>

          {/* Filter chips */}
          <div className="flex items-center gap-2 overflow-x-auto pt-1 scrollbar-hide">
            {profile.activeSemesterOrder && (
              <button
                type="button"
                onClick={() => setScope("semester")}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold border shrink-0 min-h-[38px] transition-colors ${
                  scope === "semester"
                    ? "bg-primary/14 text-primary border-primary/35"
                    : "bg-card text-muted-foreground border-border"
                }`}
              >
                For Sem {profile.activeSemesterOrder}
              </button>
            )}
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border shrink-0 min-h-[38px] transition-colors ${
                scope === "all"
                  ? "bg-primary/14 text-primary border-primary/35"
                  : "bg-card text-muted-foreground border-border"
              }`}
            >
              All semesters
            </button>
            <button
              type="button"
              onClick={() => setScope("unread")}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border shrink-0 min-h-[38px] transition-colors ${
                scope === "unread"
                  ? "bg-primary/14 text-primary border-primary/35"
                  : "bg-card text-muted-foreground border-border"
              }`}
            >
              Unread
            </button>
          </div>
        </header>

        {loadingNotices && loadingAlerts ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-md" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Resource Updates */}
            <section className="space-y-2.5">
              <h2 className="text-[14px] font-bold text-foreground px-0.5">
                Resource updates
              </h2>
              {filteredAlerts.length > 0 ? (
                <div className="space-y-2.5">
                  {filteredAlerts.slice(0, 12).map((alert) => {
                    const unread = new Date(alert.created_at).getTime() > lastReadMs;
                    const dest = alert.target_url && alert.target_url.startsWith("/")
                      ? alert.target_url
                      : alert.subject_id
                        ? `/subject/${alert.subject_id}`
                        : null;
                    return (
                      <article
                        key={alert.id}
                        className="rounded-md border border-border bg-card p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.1em]">
                          <span className="inline-flex items-center gap-1.5 text-primary">
                            {unread && (
                              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            )}
                            {alert.category === "resource" ? "New resource" : alert.category}
                          </span>
                          <span className="font-medium text-muted-foreground normal-case tracking-normal">
                            {formatShortRelative(alert.created_at)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-foreground leading-snug">
                          {alert.title}
                        </p>
                        {alert.message && (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {alert.message}
                          </p>
                        )}
                        {dest && (
                          <div className="pt-1">
                            <Link
                              to={dest}
                              className="study-open"
                            >
                              <span>Open resource</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border bg-card p-5 text-xs text-muted-foreground">
                  No matching resource updates right now.
                </div>
              )}
            </section>

            {/* College Updates / Notices */}
            <section className="space-y-2.5">
              <h2 className="text-[14px] font-bold text-foreground px-0.5">
                College updates
              </h2>
              {noticeError ? (
                <div className="rounded-md border border-border bg-card p-5 text-xs text-destructive">
                  Could not load college notices. Pull down to retry.
                </div>
              ) : filteredNotices.length > 0 ? (
                <div className="space-y-2.5">
                  {filteredNotices.map((notice) => {
                    const unread = new Date(notice.created_at).getTime() > lastReadMs;
                    return (
                      <article
                        key={notice.id}
                        className="rounded-md border border-border bg-card p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.1em]">
                          <span className="inline-flex items-center gap-1.5 text-foreground">
                            {unread && (
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            )}
                            {notice.type}
                          </span>
                          <span className="font-medium text-muted-foreground normal-case tracking-normal">
                            {formatShortRelative(notice.created_at)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-foreground leading-snug">
                          {notice.title}
                        </p>
                        {notice.description && (
                          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                            {notice.description}
                          </p>
                        )}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setSelectedNotice(notice)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3.5 min-h-[38px] text-xs font-semibold text-primary hover:bg-primary/20 active:scale-[0.985] transition-all"
                          >
                            <span>View notice</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border bg-card p-6 text-center space-y-2">
                  <Bell className="h-5 w-5 text-muted-foreground mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    No college notices match this filter.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <NoticeDetailDialog
        notice={selectedNotice}
        onClose={() => setSelectedNotice(null)}
      />

      <Footer />
    </div>
  );
};

export default NoticeBoard;
