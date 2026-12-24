import { getSubjectMonogram } from "@/lib/app-mode";
import type { SubjectMode } from "@/lib/public-rest";
import { ArrowLeft, BookMarked } from "@/components/icons";
import type { SubjectSectionKey } from "./types";

interface SubjectHeaderProps {
  name: string;
  code: string;
  semesterLabel?: string;
  mode: SubjectMode;
  unitCount: number;
  activeTab: SubjectSectionKey;
  availableTabs: { key: SubjectSectionKey; label: string }[];
  saved: boolean;
  onBack: () => void;
  onToggleSave: () => void;
  onTabChange: (tab: SubjectSectionKey) => void;
}

function getToneStyle(mode: SubjectMode): React.CSSProperties {
  if (mode === "integrated") {
    return { backgroundColor: "var(--tone-sand, #F5F1EA)", color: "var(--tone-sand-ink, #6B4E16)" };
  }
  if (mode === "lab") {
    return { backgroundColor: "var(--tone-slate, #EEF1F5)", color: "var(--tone-slate-ink, #334155)" };
  }
  return { backgroundColor: "var(--tone-sage, #EAF2FE)", color: "var(--tone-sage-ink, #1D4ED8)" };
}

export function SubjectHeader({
  name,
  code,
  semesterLabel,
  mode,
  unitCount,
  activeTab,
  availableTabs,
  saved,
  onBack,
  onToggleSave,
  onTabChange,
}: SubjectHeaderProps) {
  const modeMeta =
    mode === "integrated"
      ? "INTEGRATED"
      : mode === "lab"
        ? "LABORATORY"
        : "THEORY";

  return (
    <div className="bg-background border-b border-border pt-[env(safe-area-inset-top,0px)]">
      {/* Slim Top Navigation Bar */}
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-medium text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Subject</span>
        </button>

        <button
          type="button"
          onClick={onToggleSave}
          aria-label={saved ? "Remove subject bookmark" : "Save subject"}
          className={`flex h-10 w-10 items-center justify-center rounded-md border transition-colors ${
            saved
              ? "border-primary/40 bg-secondary text-primary"
              : "border-transparent text-foreground hover:bg-muted"
          }`}
        >
          <BookMarked className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Subject Identity + Underline Tabs */}
      <div className="mx-auto max-w-2xl px-5 pt-2 space-y-3.5">
        <span
          style={getToneStyle(mode)}
          className="inline-flex h-10 min-w-[40px] px-2.5 items-center justify-center rounded text-xs font-bold tracking-tight"
        >
          {getSubjectMonogram(name, code)}
        </span>

        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {code} · {modeMeta}
          </p>
          <h1 className="text-[28px] font-bold leading-[1.12] tracking-tight text-foreground">
            {name}
          </h1>
          <p className="text-xs text-muted-foreground">
            {semesterLabel ? `${semesterLabel} · ` : ""}
            {mode === "lab"
              ? "Practical lab materials"
              : mode === "integrated"
                ? `Theory + practical lab · ${unitCount} units`
                : `${unitCount} units`}
          </p>
        </div>

        {/* Underline Tabs */}
        <div
          role="tablist"
          aria-label="Subject sections"
          className="flex items-center gap-5 overflow-x-auto scrollbar-hide -mx-5 px-5 pt-1"
        >
          {availableTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.key)}
                className={`relative pb-3 text-sm shrink-0 transition-colors min-h-[40px] ${
                  active
                    ? "font-bold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-t-sm bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
