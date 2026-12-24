import {
  Dialog,
  DialogContent, DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  Clock,
  Download,
  HelpCircle,
} from "@/components/icons";
import { getReadingPosition } from "@/lib/app-profile";
import { FileFormatTile } from "./SubjectEmblem";
import { getShortFileTag, type SubjectResource } from "./types";

interface UnitResourceSheetProps {
  open: boolean;
  onClose: () => void;
  subjectId?: number;
  subjectName: string;
  subjectCode: string;
  semesterLabel?: string;
  selectedUnitNum: number;
  onSelectUnitNum: (num: number) => void;
  items: SubjectResource[];
  unitStudied: boolean;
  onToggleUnitStudied: () => void;
  isResourceSavedFn: (id: string) => boolean;
  onToggleSaveResource: (res: SubjectResource) => void;
  onOpenResource: (res: SubjectResource) => void;
  onDownloadResource: (res: SubjectResource) => void;
}

/**
 * Screen 06 - Unit Resource List.
 * Switch units 1-5, open/resume files, bookmark, download when permitted,
 * and manually toggle "Mark Unit X as studied".
 */
export function UnitResourceSheet({
  open,
  onClose,
  subjectName,
  subjectCode,
  semesterLabel,
  selectedUnitNum,
  onSelectUnitNum,
  items,
  unitStudied,
  onToggleUnitStudied,
  isResourceSavedFn,
  onToggleSaveResource,
  onOpenResource,
  onDownloadResource,
}: UnitResourceSheetProps) {
  const unitLabel = `Unit ${selectedUnitNum}`;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="w-screen max-w-none sm:max-w-lg h-[100dvh] sm:h-[88vh] p-0 gap-0 rounded-none sm:rounded-lg border-0 sm:border border-border bg-background flex flex-col overflow-hidden [&>button]:hidden">
        <DialogDescription className="sr-only">Choose a file to read, save or download for this unit.</DialogDescription>
        {/* Top Bar */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-medium text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Lecture notes</span>
          </button>
          <span className="text-[11px] font-medium text-muted-foreground">
            {subjectCode}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground truncate">
              {subjectName} · {subjectCode}
            </p>
            <DialogTitle className="text-[28px] font-bold tracking-tight leading-tight">
              {unitLabel}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Lecture resources · {items.length} {items.length === 1 ? "file" : "files"}
            </p>
          </div>

          {/* 1..5 Unit Switcher */}
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((num) => {
              const active = num === selectedUnitNum;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectUnitNum(num)}
                  className={`h-10 rounded-md border text-xs font-bold tabular-nums transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:border-primary/40"
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          {/* Resource Cards */}
          <div className="space-y-3">
            <h3 className="text-[14px] font-bold text-foreground">Resources</h3>

            {items.length > 0 ? (
              items.map((res) => {
                const key = String(res.id || res.file_url);
                const saved = isResourceSavedFn(key);
                const pos = getReadingPosition(key);
                const tag = getShortFileTag(res.file_url);

                return (
                  <div
                    key={key}
                    className="rounded-md border border-border bg-card p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <FileFormatTile tag={tag} />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {res.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {res.description || `${tag} resource`}
                        </p>
                        {pos && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-primary pt-1">
                            <Clock className="h-3 w-3" />
                            <span>Last read · {pos}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        onClick={() => onOpenResource(res)}
                        className="flex-1 min-w-0 h-auto min-h-11 whitespace-normal rounded-xl text-sm font-semibold justify-center px-2"
                        variant="default"
                      >
                        <span>{pos ? "Resume reading" : "Open resource"}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveResource(res)}
                        aria-label={saved ? "Remove bookmark" : "Bookmark resource"}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          saved
                            ? "border-primary/40 bg-primary/12 text-primary"
                            : "border-border bg-secondary/50 text-foreground hover:bg-muted"
                        }`}
                      >
                        <BookMarked className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadResource(res)}
                        aria-label="Download resource"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/50 text-foreground hover:bg-muted transition-colors"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-md border border-dashed border-border bg-card p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-foreground">
                  No files uploaded for {unitLabel} yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Check back once materials for this unit are added.
                </p>
              </div>
            )}
          </div>

          {/* Manual Progress Checkbox */}
          <button
            type="button"
            aria-pressed={unitStudied}
            onClick={onToggleUnitStudied}
            className="w-full flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3.5 text-left hover:bg-muted/40 transition-colors min-h-[56px]"
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                unitStudied
                  ? "bg-primary border-primary text-primary-foreground"
                  : "border-border bg-background"
              }`}
            >
              {unitStudied && <Check className="h-3.5 w-3.5" />}
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Mark {unitLabel} as studied
              </p>
              <p className="text-[11px] text-muted-foreground">
                Update your own progress (never inferred automatically)
              </p>
            </div>
          </button>

          {/* Report Missing / Incorrect Material */}
          <a
            href={`mailto:notescsbsbmsce@gmail.com?subject=${encodeURIComponent(
              `Material report: ${subjectName} (${subjectCode})${
                semesterLabel ? ` - ${semesterLabel}` : ""
              } - ${unitLabel}`
            )}&body=${encodeURIComponent(
              `Subject: ${subjectName} (${subjectCode})\nSemester: ${
                semesterLabel || "Not specified"
              }\nUnit: ${unitLabel}\n\nIssue (missing file / wrong notes / broken link):\n`
            )}`}
            className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-border bg-card px-3.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 min-h-[40px] transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Report missing or incorrect material</span>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
