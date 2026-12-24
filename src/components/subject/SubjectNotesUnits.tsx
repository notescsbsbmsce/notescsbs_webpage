import { Link } from "react-router-dom";
import { Check, ChevronRight, Download } from "@/components/icons";
import type { SubjectResource } from "./types";

interface SubjectNotesUnitsProps {
  subjectId: number;
  unitGroups: { unitNum: number; label: string; items: SubjectResource[] }[];
  completedUnits: string[];
  hasLastOpenedInUnit: (unitLabel: string) => boolean;
  onSelectUnit: (unitNum: number) => void;
  onDownloadAvailable: () => void;
}

/**
 * Screen 05 - Subject Overview (Lecture Notes Units).
 * Progress is 100% manually controlled by the student - never auto-inferred from opening files.
 */
export function SubjectNotesUnits({
  subjectId,
  unitGroups,
  completedUnits,
  hasLastOpenedInUnit,
  onSelectUnit,
  onDownloadAvailable,
}: SubjectNotesUnitsProps) {
  const totalUnits = unitGroups.length || 5;
  const doneCount = unitGroups.filter((g) => completedUnits.includes(g.label)).length;
  const progressPct = Math.round((doneCount / totalUnits) * 100);
  const totalResources = unitGroups.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="space-y-5">
      {/* Manual Study Progress Card */}
      <section className="rounded-md bg-secondary/65 border border-border px-4 py-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-foreground">Study progress</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {doneCount} of {totalUnits} units marked complete
            </p>
          </div>
          <span className="text-lg font-bold text-foreground tabular-nums">
            {progressPct}%
          </span>
        </div>
        <div className="h-[5px] w-full rounded-full bg-border/80 overflow-hidden">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Lecture Notes Unit List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[15px] font-bold text-foreground">Lecture notes</h2>
          <span className="text-[11px] text-muted-foreground">
            {totalResources} {totalResources === 1 ? "resource" : "resources"}
          </span>
        </div>

        <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
          {unitGroups.map((group) => {
            const done = completedUnits.includes(group.label);
            const inProgress = !done && hasLastOpenedInUnit(group.label);
            const count = group.items.length;
            const subtitle =
              count === 0
                ? "Not uploaded yet"
                : `${count} ${count === 1 ? "resource" : "resources"}${
                    inProgress ? " · In progress" : ""
                  }`;

            return (
              <button
                key={group.unitNum}
                type="button"
                onClick={() => onSelectUnit(group.unitNum)}
                className="w-full flex items-center gap-3.5 px-3.5 py-3.5 min-h-[60px] text-left hover:bg-muted/50 active:bg-muted transition-colors"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-muted/50 text-xs font-bold text-foreground tabular-nums">
                  {String(group.unitNum).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-foreground leading-tight">
                    {group.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {subtitle}
                  </p>
                </div>
                {done ? (
                  <span
                    aria-label="Marked studied"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-primary border border-primary/25"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Utility Actions */}
      <div className="space-y-2.5 pt-1">
        {totalResources > 0 && (
          <button
            type="button"
            onClick={onDownloadAvailable}
            className="w-full flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary/12 px-4 py-3 min-h-[44px] text-xs font-semibold text-primary hover:bg-primary/20 active:scale-[0.99] transition-all"
          >
            <Download className="h-4 w-4" />
            <span>Download available unit notes</span>
          </button>
        )}

        <Link
          to={`/contribute?subject=${subjectId}`}
          className="w-full flex items-center justify-center gap-2 rounded-md border border-border bg-card px-4 py-2.5 min-h-[42px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.99] transition-all"
        >
          <span>Missing a unit? Contribute or request material</span>
        </Link>
      </div>
    </div>
  );
}
