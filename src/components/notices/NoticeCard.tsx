import { Capacitor } from "@capacitor/core";
import { Badge } from "@/components/ui/badge";
import { Bell, Calendar, ExternalLink, FileText } from "@/components/icons";
import { isSafeHttpUrl, type NoticeRecord } from "@/lib/public-rest";
import { triggerNotificationPromptOnAction } from "@/lib/push-notifications";

export const isImageNoticeAttachment = (url: string) =>
  /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(url.trim());

export const openNoticeExternal = async (
  url: string,
  reason: "download" | "resource" = "resource"
) => {
  if (!isSafeHttpUrl(url)) return;
  if (Capacitor.isNativePlatform()) {
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
      void triggerNotificationPromptOnAction(reason);
      return;
    } catch {
      // Fallback to window.open
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
  void triggerNotificationPromptOnAction(reason);
};

export function getNoticeAccent(type: string) {
  switch (type.toLowerCase()) {
    case "syllabus":
      return {
        stripe: "bg-blue-500",
        softBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
        badgeBorder: "border-blue-500/25 text-blue-700 dark:text-blue-300",
        icon: <FileText className="h-4 w-4" />,
      };
    case "time table":
      return {
        stripe: "bg-emerald-500",
        softBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        badgeBorder: "border-emerald-500/25 text-emerald-700 dark:text-emerald-300",
        icon: <Calendar className="h-4 w-4" />,
      };
    default:
      return {
        stripe: "bg-amber-500",
        softBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
        badgeBorder: "border-amber-500/25 text-amber-700 dark:text-amber-300",
        icon: <Bell className="h-4 w-4" />,
      };
  }
}

interface NoticeCardProps {
  notice: NoticeRecord;
  onSelect: (notice: NoticeRecord) => void;
}

export function NoticeCard({ notice, onSelect }: NoticeCardProps) {
  const accent = getNoticeAccent(notice.type);
  const formattedDate = new Date(notice.created_at).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <article
      onClick={() => onSelect(notice)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(notice);
        }
      }}
      className="group relative flex flex-col justify-between rounded-2xl bg-card border border-border/80 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {/* Subtle top category stripe */}
      <div className={`h-1 w-full ${accent.stripe}`} />

      <div className="p-5 flex-1 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant="outline"
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-transparent ${accent.badgeBorder}`}
          >
            {notice.type}
          </Badge>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent.softBg}`}>
            {accent.icon}
          </div>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold tracking-tight text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            {notice.title}
          </h3>
          {notice.description && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {notice.description}
            </p>
          )}
        </div>

        <div className="mt-auto pt-3 border-t border-border/60 flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">
            {formattedDate}
          </span>
          {notice.file_url && isSafeHttpUrl(notice.file_url) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void openNoticeExternal(notice.file_url!);
              }}
              title="Open attachment in new tab"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              <span>Open</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
