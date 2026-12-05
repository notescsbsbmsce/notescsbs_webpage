import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, ExternalLink } from "@/components/icons";
import { getDriveDownloadUrl, isSafeHttpUrl } from "@/lib/admin-utils";
import { UniversalFileViewer } from "@/components/UniversalFileViewer";

interface ResourcePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fileUrl: string;
}

export function ResourcePreviewDialog({
  open,
  onOpenChange,
  title,
  fileUrl,
}: ResourcePreviewDialogProps) {
  const safeUrl = isSafeHttpUrl(fileUrl) ? fileUrl : "";
  const downloadUrl = safeUrl ? getDriveDownloadUrl(safeUrl) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] sm:w-[95vw] h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="p-3 sm:p-4 pb-2 border-b border-border shrink-0">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-sm sm:text-lg font-semibold truncate pr-6">
              {title}
            </DialogTitle>
            {safeUrl && (
              <div className="flex items-center gap-2 shrink-0 pr-8">
                <Button variant="outline" size="sm" asChild className="h-8 px-2.5 sm:px-3">
                  <a href={downloadUrl} download target="_blank" rel="noopener noreferrer">
                    <Download className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                </Button>
                <Button variant="ghost" size="sm" asChild className="h-8 px-2.5 sm:px-3">
                  <a href={safeUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Open</span>
                  </a>
                </Button>
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 bg-muted/30">
          <UniversalFileViewer url={fileUrl} title={title} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
