import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Skeleton } from "@/components/ui/skeleton";
import { NoticeCard } from "@/components/notices/NoticeCard";
import { NoticeDetailDialog } from "@/components/notices/NoticeDetailDialog";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { Bell, RefreshCw } from "@/components/icons";
import { fetchPublicNotices, type NoticeRecord } from "@/lib/public-rest";

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "time table", label: "Time Tables" },
  { key: "syllabus", label: "Syllabus" },
  { key: "notice", label: "Circulars" },
] as const;

const NoticeBoard = () => {
  const [selectedNotice, setSelectedNotice] = useState<NoticeRecord | null>(null);
  const [activeTypeFilter, setActiveTypeFilter] = useState<string>("all");
  const [searchParams, setSearchParams] = useSearchParams();

  const { data: notices, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 2 * 60 * 1000,
  });

  const { pullDistance, isPullRefreshing } = usePullToRefresh({
    onRefresh: () => refetch(),
  });

  const filteredNotices = (notices || []).filter((n) => {
    if (activeTypeFilter === "all") return true;
    return n.type.toLowerCase() === activeTypeFilter;
  });

  useEffect(() => {
    const noticeId = searchParams.get("notice");
    if (!noticeId || !notices || notices.length === 0) return;
    const match = notices.find((n) => String(n.id) === noticeId);
    if (match) {
      setSelectedNotice(match);
      const next = new URLSearchParams(searchParams);
      next.delete("notice");
      setSearchParams(next, { replace: true });
    }
  }, [notices, searchParams, setSearchParams]);

  const showSyncIndicator = isFetching || isPullRefreshing;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Notice Board | Notes CSBS"
        description="Stay updated with the latest announcements, syllabus, and time tables for upcoming exams."
        canonicalPath="/notices"
      />

      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-6 sm:pt-12 pb-24 max-w-5xl space-y-6">
        {/* Pull-to-refresh indicator */}
        {(pullDistance > 0 || isPullRefreshing) && (
          <div
            className="flex items-center justify-center transition-all duration-150 overflow-hidden"
            style={{ height: isPullRefreshing ? 40 : Math.min(48, pullDistance * 0.7) }}
            aria-live="polite"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border shadow-sm text-[11px] font-semibold text-muted-foreground">
              <RefreshCw
                className={`h-3.5 w-3.5 text-primary ${
                  isPullRefreshing ? "animate-spin" : ""
                }`}
                style={
                  isPullRefreshing
                    ? undefined
                    : { transform: `rotate(${pullDistance * 3}deg)` }
                }
              />
              <span>
                {isPullRefreshing
                  ? "Updating notices..."
                  : pullDistance >= 60
                    ? "Release to update"
                    : "Pull to refresh"}
              </span>
            </div>
          </div>
        )}

        {/* Heading + quiet live-sync status */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                  BMSCE CSBS
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  Notice Board
                </h1>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/50 border border-border/60 text-[11px] font-medium text-muted-foreground">
              {showSyncIndicator ? (
                <>
                  <RefreshCw className="h-3 w-3 animate-spin text-primary" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>Auto-synced</span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm text-muted-foreground max-w-xl">
            Timetables, syllabi, and official circulars. Pull down on mobile to check instantly.
          </p>

          {/* Clean single-row category filters (no clunky Refresh button row) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            {FILTER_TABS.map((tab) => {
              const active = activeTypeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTypeFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border/80 hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Notices Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-16 rounded-2xl border border-border/80 bg-card px-6">
            <p className="text-sm font-semibold text-destructive">
              Could not load notices right now.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Check your connection or pull down to retry.
            </p>
          </div>
        ) : filteredNotices.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredNotices.map((notice) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                onSelect={setSelectedNotice}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 rounded-2xl border border-dashed border-border bg-card/50 px-6">
            <div className="w-12 h-12 rounded-2xl bg-muted mx-auto flex items-center justify-center text-muted-foreground mb-4">
              <Bell className="h-6 w-6" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              {activeTypeFilter === "all"
                ? "No notices posted yet"
                : "No notices in this category"}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              New timetables, syllabi, and circulars appear here automatically.
            </p>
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
