import { ChevronRight, FlaskConical } from "@/components/icons";
import type { SubjectResource } from "./types";

interface SubjectLabsTabProps {
  labs: SubjectResource[];
  onOpenLab: (res: SubjectResource) => void;
}

/**
 * Screen 17 - Integrated Lab Materials.
 * Separates practical tasks from lecture units cleanly using live database records.
 */
export function SubjectLabsTab({ labs, onOpenLab }: SubjectLabsTabProps) {
  const manuals = labs.filter((l) => /manual|reference|handbook|guide/i.test(l.title));
  const tasks = labs.filter((l) => !manuals.includes(l));

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[15px] font-bold text-foreground">Practical tasks</h2>
          <span className="text-[11px] text-muted-foreground">
            {tasks.length} {tasks.length === 1 ? "item" : "items"}
          </span>
        </div>

        {tasks.length > 0 ? (
          <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
            {tasks.map((item, idx) => (
              <button
                key={item.id || item.file_url}
                type="button"
                onClick={() => onOpenLab(item)}
                className="w-full flex items-center gap-3.5 px-3.5 py-3 min-h-[60px] text-left hover:bg-muted/50 transition-colors"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border bg-muted/50 text-xs font-bold text-foreground tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-foreground leading-snug truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {item.unit || `Task ${idx + 1}`} · Lab materials
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-semibold text-foreground shrink-0">
                  <span>Open</span>
                  <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
            No practical lab tasks uploaded for this subject yet.
          </div>
        )}
      </section>

      {manuals.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-bold text-foreground px-0.5">Lab reference</h2>
          <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
            {manuals.map((item) => (
              <button
                key={item.id || item.file_url}
                type="button"
                onClick={() => onOpenLab(item)}
                className="w-full flex items-center gap-3.5 px-3.5 py-3 min-h-[60px] text-left hover:bg-muted/50 transition-colors"
              >
                <span
                  style={{
                    backgroundColor: "var(--tone-sand, #F5F1EA)",
                    color: "var(--tone-sand-ink, #6B4E16)",
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                >
                  <FlaskConical className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Manual, workflow and reference document
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-semibold text-foreground shrink-0">
                  <span>Open</span>
                  <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
