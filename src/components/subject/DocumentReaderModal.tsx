import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { UniversalFileViewer } from "@/components/UniversalFileViewer";
import {
  ArrowLeft,
  BookMarked,
  Download,
  ExternalLink,
  Share2,
} from "@/components/icons";
import { getReadingPosition, saveReadingPosition } from "@/lib/app-profile";
import { getShortFileTag, openExternalUrl } from "./types";

interface DocumentReaderModalProps {
  file: {
    id?: string;
    type?: string;
    url: string;
    title: string;
    unit?: string;
  } | null;
  subjectName: string;
  saved: boolean;
  onClose: () => void;
  onToggleSave: () => void;
  onDownload: () => void;
  onShare: () => void;
}

/**
 * Screen 07 - Focused Document Reader.
 * Full-height distraction-free mobile reader with Save, Download, Share, Source,
 * and honest device-local reading-position note (external embeds may not expose page state).
 */
export function DocumentReaderModal({
  file,
  subjectName,
  saved,
  onClose,
  onToggleSave,
  onDownload,
  onShare,
}: DocumentReaderModalProps) {
  const fileKey = file ? String(file.id || file.url) : "";
  const [positionInput, setPositionInput] = useState("");
  const [editingPos, setEditingPos] = useState(false);

  useEffect(() => {
    if (!fileKey) return;
    setPositionInput(getReadingPosition(fileKey));
    setEditingPos(false);
  }, [fileKey]);

  const handleSavePosition = () => {
    if (!fileKey) return;
    saveReadingPosition(fileKey, positionInput);
    setEditingPos(false);
  };

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-screen max-w-none h-[100dvh] p-0 gap-0 rounded-none border-0 bg-background flex flex-col overflow-hidden [&>button]:hidden">
        {file && (
          <>
            {/* Top Bar */}
            <div className="flex h-14 items-center justify-between gap-3 px-4 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 min-w-0 min-h-[44px] text-sm font-semibold text-foreground"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <DialogTitle className="truncate text-sm font-semibold">
                  {file.title}
                </DialogTitle>
              </button>
              <button
                type="button"
                onClick={() => void openExternalUrl(file.url)}
                aria-label="Open original source"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>

            {/* Metadata Strip */}
            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-muted/40 border-b border-border text-[11px] text-muted-foreground shrink-0">
              <span className="font-semibold text-foreground">
                {getShortFileTag(file.url)}
              </span>
              <span className="truncate">
                {subjectName}
                {file.unit ? ` · ${file.unit}` : ""}
              </span>
            </div>

            {/* Full-Height Viewer Canvas */}
            <div className="flex-1 min-h-0 bg-muted/25">
              <UniversalFileViewer url={file.url} title={file.title} />
            </div>

            {/* Reading Position Bar (honest manual/local note) */}
            <div className="border-t border-border bg-background px-4 py-2 shrink-0">
              {editingPos ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={positionInput}
                    onChange={(e) => setPositionInput(e.target.value)}
                    placeholder="e.g. Slide 8 or Page 14"
                    className="h-9 rounded-md text-xs bg-card"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSavePosition();
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSavePosition}
                    className="px-3 h-9 rounded-md bg-primary text-primary-foreground text-xs font-semibold shrink-0"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingPos(true)}
                  className="w-full text-center text-[11px] text-muted-foreground hover:text-foreground py-1"
                >
                  {positionInput
                    ? `Bookmark position: ${positionInput} (tap to edit)`
                    : "Tap to save your page / slide position on this device"}
                </button>
              )}
            </div>

            {/* Bottom 4-Action Toolbar */}
            <div className="border-t border-border bg-card safe-area-inset-bottom shrink-0">
              <div className="grid grid-cols-4 px-2 py-1.5">
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium ${
                    saved ? "text-primary font-semibold" : "text-foreground"
                  }`}
                >
                  <BookMarked className="h-[18px] w-[18px]" />
                  <span>{saved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownload}
                  className="flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium text-foreground"
                >
                  <Download className="h-[18px] w-[18px]" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={onShare}
                  className="flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium text-foreground"
                >
                  <Share2 className="h-[18px] w-[18px]" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openExternalUrl(file.url)}
                  className="flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium text-foreground"
                >
                  <ExternalLink className="h-[18px] w-[18px]" />
                  <span>Source</span>
                </button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
