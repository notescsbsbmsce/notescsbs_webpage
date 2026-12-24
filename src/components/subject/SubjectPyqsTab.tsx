import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  Check,
  ChevronRight,
  FileText,
} from "@/components/icons";
import type { SubjectResource } from "./types";

interface SubjectPyqsTabProps {
  papers: SubjectResource[];
  completedResourceIds: string[];
  onOpenPaper: (res: SubjectResource) => void;
  onCreateStudyPlan: () => void;
}

type ExamFilter = "all" | "cie" | "see";

function examLabel(type: string): string {
  switch (type) {
    case "cie1": return "CIE 1";
    case "cie2": return "CIE 2";
    case "cie3": return "CIE 3";
    case "see": return "SEE";
    default: return type.toUpperCase();
  }
}

/**
 * Screen 09 - Previous Question Papers.
 * Only actual uploaded papers appear (never mock listings).
 */
export function SubjectPyqsTab({
  papers,
  completedResourceIds,
  onOpenPaper,
  onCreateStudyPlan,
}: SubjectPyqsTabProps) {
  const [filter, setFilter] = useState<ExamFilter>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");

  const years = useMemo(() => {
    const set = new Set<string>();
    papers.forEach((p) => {
      if (p.year) set.add(String(p.year));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [papers]);

  const filtered = useMemo(() => {
    return papers.filter((p) => {
      if (filter === "cie" && !["cie1", "cie2", "cie3"].includes(p.type)) return false;
      if (filter === "see" && p.type !== "see") return false;
      if (yearFilter !== "all" && String(p.year) !== yearFilter) return false;
      return true;
    });
  }, [papers, filter, yearFilter]);

  const ciePapers = filtered
    .filter((p) => ["cie1", "cie2", "cie3"].includes(p.type))
    .sort((a, b) => b.type.localeCompare(a.type) || String(b.year).localeCompare(String(a.year)));

  const seePapers = filtered
    .filter((p) => p.type === "see")
    .sort((a, b) => String(b.year).localeCompare(String(a.year)));

  const renderGroup = (heading: string, items: SubjectResource[]) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2">
        <h3 className="text-[14px] font-bold text-foreground px-0.5">{heading}</h3>
        <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((paper) => {
            const key = String(paper.id || paper.file_url);
            const practised = completedResourceIds.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onOpenPaper(paper)}
                className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50 transition-colors"
              >
                <span
                  style={
                    heading.startsWith("CIE")
                      ? {
                          backgroundColor: "var(--tone-sand, #F5F1EA)",
                          color: "var(--tone-sand-ink, #6B4E16)",
                        }
                      : {
                          backgroundColor: "var(--tone-slate, #EEF1F5)",
                          color: "var(--tone-slate-ink, #334155)",
                        }
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                >
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {paper.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {examLabel(paper.type)}
                    {paper.year ? ` · ${paper.year}` : ""}
                    {practised ? " · Practised" : ""}
                  </p>
                </div>
                {practised ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary shrink-0">
                    <Check className="h-3 w-3" />
                    <span>Done</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-semibold text-foreground shrink-0">
                    <span>Open</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
        {(
          [
            { key: "all", label: "All papers" },
            { key: "cie", label: "CIE" },
            { key: "see", label: "SEE" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 border min-h-[38px] transition-colors ${
              filter === tab.key
                ? "bg-primary/14 text-primary border-primary/35"
                : "bg-card text-muted-foreground border-border"
            }`}
          >
            {tab.label}
          </button>
        ))}

        {years.length > 0 && (
          <select
            aria-label="Filter papers by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="h-[38px] rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground shrink-0"
          >
            <option value="all">Year</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 rounded-md border border-border bg-secondary/60 p-3.5">
        <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-foreground">
            Prepare with previous papers
          </p>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Open, attempt, and mark papers as practised inside the reader.
          </p>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-5">
          {renderGroup("CIE papers", ciePapers)}
          {renderGroup("SEE papers", seePapers)}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
          {papers.length === 0
            ? "No question papers have been uploaded for this subject yet."
            : "No papers match the selected filter."}
        </div>
      )}

      <Button
        type="button"
        onClick={onCreateStudyPlan}
        className="w-full h-12 rounded-md text-sm font-semibold justify-between px-5"
      >
        <span>Create an exam study plan</span>
        <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
