import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, ExternalLink } from "@/components/icons";
import {
  extractDriveFileId,
  getDriveDownloadUrl,
  isSafeHttpUrl,
  optimizeDriveUrl,
  type NoticeRecord,
} from "@/lib/public-rest";
import {
  getNoticeAccent,
  isImageNoticeAttachment,
  openNoticeExternal,
} from "@/components/notices/NoticeCard";

interface NoticeDetailDialogProps {
  notice: NoticeRecord | null;
  onClose: () => void;
}

export function NoticeDetailDialog({ notice, onClose }: NoticeDetailDialogProps) {
  return (
    <Dialog open={Boolean(notice)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-background border border-border shadow-2xl rounded-2xl p-0">
        {notice && (() => {
          const accent = getNoticeAccent(notice.type);
          const rawUrl = notice.file_url;
          const hasValidUrl = Boolean(rawUrl && isSafeHttpUrl(rawUrl));

          return (
            <div className="relative">
              <div className={`h-1.5 w-full ${accent.stripe}`} />

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accent.softBg}`}
                  >
                    {accent.icon}
                  </div>
                  <div>
                    <Badge
                      variant="outline"
                      className={`rounded-full px-2.5 py-0 text-[10px] font-bold uppercase tracking-wider mb-1 ${accent.badgeBorder}`}
                    >
                      {notice.type}
                    </Badge>
                    <p className="text-xs font-medium text-muted-foreground">
                      Posted on{" "}
                      {new Date(notice.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                <DialogHeader className="text-left space-y-2">
                  <DialogTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-tight">
                    {notice.title}
                  </DialogTitle>
                  <DialogDescription className="sr-only">
                    Notice details and attachment preview for {notice.title}
                  </DialogDescription>
                </DialogHeader>

                {notice.description && (
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {notice.description}
                  </p>
                )}

                {hasValidUrl && rawUrl && (() => {
                  const embedUrl = optimizeDriveUrl(rawUrl);
                  const hasDriveId = Boolean(extractDriveFileId(rawUrl));
                  const isImage = isImageNoticeAttachment(rawUrl);

                  return (
                    <div className="pt-5 border-t border-border/70 space-y-4">
                      <div className="rounded-xl overflow-hidden border border-border bg-muted/20">
                        {isImage ? (
                          <img
                            src={rawUrl}
                            alt={notice.title}
                            className="w-full max-h-[420px] object-contain mx-auto cursor-pointer"
                            onClick={() => void openNoticeExternal(rawUrl)}
                          />
                        ) : (
                          <iframe
                            src={embedUrl}
                            title={notice.title}
                            className="w-full h-[360px] sm:h-[440px] border-0"
                            loading="lazy"
                            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                          />
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-2.5">
                        <Button
                          type="button"
                          onClick={() => void openNoticeExternal(rawUrl)}
                          className="w-full sm:w-auto h-11 px-6 rounded-xl font-semibold gap-2 text-sm"
                        >
                          <ExternalLink className="h-4 w-4" />
                          <span>Open in New Tab</span>
                        </Button>
                        {hasDriveId && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              void openNoticeExternal(
                                getDriveDownloadUrl(rawUrl),
                                "download"
                              )
                            }
                            className="w-full sm:w-auto h-11 px-5 rounded-xl font-semibold gap-2 text-sm"
                          >
                            <Download className="h-4 w-4" />
                            <span>Download</span>
                          </Button>
                        )}
                        <p className="text-[11px] text-muted-foreground text-center sm:text-left sm:ml-auto">
                          Open in a new tab for full-screen zoom.
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          );
        })()}
      </DialogContent>
    </Dialog>
  );
}
