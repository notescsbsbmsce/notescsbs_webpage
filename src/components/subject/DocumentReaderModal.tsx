import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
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
        <DialogDescription className="sr-only">Read, save or share this file. If the preview fails, open the original source.</DialogDescription>
        {file && (
          <>
            {/* Top Bar */}
            <div className="flex h-14 items-center justify-between gap-3 px-4 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to resources"
                className="inline-flex items-center gap-2 min-w-0 min-h-[40px] rounded-md px-2 -ml-1 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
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
                className="study-open"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Source</span>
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
            <div className="border-t border-border bg-background px-4 py-2 shrink-0 flex justify-center">
              {editingPos ? (
                <div className="flex w-full items-center gap-2">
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
                    className="px-3.5 h-9 rounded-md bg-primary text-primary-foreground text-xs font-semibold shrink-0"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingPos(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-medium text-foreground hover:border-primary/40 transition-colors"
                >
                  <BookMarked className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {positionInput
                      ? `Bookmark position: ${positionInput} · Edit`
                      : "Save page / slide position on this device"}
                  </span>
                </button>
              )}
            </div>

            {/* Bottom 4-Action Toolbar */}
            <div className="border-t border-border bg-card safe-area-inset-bottom shrink-0">
              <div className="grid grid-cols-4 gap-1.5 px-2.5 py-2">
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`flex flex-col items-center justify-center gap-1 rounded-md min-h-[48px] text-[11px] transition-colors ${
                    saved
                      ? "bg-primary/12 text-primary border border-primary/25 font-semibold"
                      : "text-foreground font-medium hover:bg-muted/60"
                  }`}
                >
                  <BookMarked className="h-[18px] w-[18px]" />
                  <span>{saved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownload}
                  className="flex flex-col items-center justify-center gap-1 rounded-md min-h-[48px] text-[11px] font-medium text-foreground hover:bg-muted/60 transition-colors"
                >
                  <Download className="h-[18px] w-[18px]" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={onShare}
                  className="flex flex-col items-center justify-center gap-1 rounded-md min-h-[48px] text-[11px] font-medium text-foreground hover:bg-muted/60 transition-colors"
                >
                  <Share2 className="h-[18px] w-[18px]" />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openExternalUrl(file.url)}
                  className="flex flex-col items-center justify-center gap-1 rounded-md min-h-[48px] text-[11px] font-medium text-foreground hover:bg-muted/60 transition-colors"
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
