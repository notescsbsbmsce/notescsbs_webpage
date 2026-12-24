import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookMarked,
  Download,
  ExternalLink,
} from "@/components/icons";
import { isExternalEmbedHost } from "@/lib/app-downloads";
import { FileFormatTile } from "./SubjectEmblem";
import { getShortFileTag, type SubjectResource } from "./types";

interface SubjectSyllabusTabProps {
  syllabi: SubjectResource[];
  semesterLabel?: string;
  isResourceSavedFn: (id: string) => boolean;
  onToggleSave: (res: SubjectResource) => void;
  onOpenSyllabus: (res: SubjectResource) => void;
  onDownloadSyllabus: (res: SubjectResource) => void;
}

/**
 * Dedicated Course Syllabus Tab inside Subject View.
 * Shows official subject syllabus documents and links cleanly to Semester-wide booklets.
 */
export function SubjectSyllabusTab({
  syllabi,
  semesterLabel,
  isResourceSavedFn,
  onToggleSave,
  onOpenSyllabus,
  onDownloadSyllabus,
}: SubjectSyllabusTabProps) {
  return (
    <div className="space-y-5">
      {syllabi.length > 0 ? (
        <div className="space-y-3">
          {syllabi.map((item) => {
            const key = String(item.id || item.file_url);
            const saved = isResourceSavedFn(key);
            const tag = getShortFileTag(item.file_url);
            const external = isExternalEmbedHost(item.file_url);

            return (
              <div
                key={key}
                className="rounded-md border border-border bg-card p-3.5 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <FileFormatTile tag={tag} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-sm font-semibold text-foreground leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Course syllabus
                      {item.year ? ` · Scheme ${item.year}` : ""}
                      {external ? " · External source" : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="tonal"
                    onClick={() => onOpenSyllabus(item)}
                    className="flex-1 h-10 rounded-md text-xs font-semibold justify-between px-4"
                  >
                    <span>Open syllabus</span>
                    {external ? (
                      <ExternalLink className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(item)}
                    aria-label={saved ? "Remove bookmark" : "Bookmark syllabus"}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      saved
                        ? "border-primary/40 bg-primary/12 text-primary"
                        : "border-border bg-secondary/50 text-foreground hover:bg-muted"
                    }`}
                  >
                    <BookMarked className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadSyllabus(item)}
                    aria-label="Download syllabus"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary/50 text-foreground hover:bg-muted transition-colors"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border bg-card p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">
            No course-specific syllabus uploaded yet
          </p>
          <p className="text-xs text-muted-foreground">
            Check the full {semesterLabel || "semester"} scheme booklet below for complete unit outlines.
          </p>
        </div>
      )}

      <Link
        to="/syllabus"
        className="flex items-center justify-between rounded-md border border-primary/25 bg-primary/10 px-4 py-3 min-h-[46px] text-xs font-semibold text-primary hover:bg-primary/15 transition-colors"
      >
        <span>Browse all {semesterLabel || "semester"} scheme syllabi</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
