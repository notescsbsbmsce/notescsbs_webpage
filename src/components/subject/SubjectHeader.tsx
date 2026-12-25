import type { SubjectMode } from "@/lib/public-rest";
import { ArrowLeft, BookMarked } from "@/components/icons";
import { SubjectEmblem } from "./SubjectEmblem";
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
      <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={saved ? "Remove subject bookmark" : "Save subject"}
          className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-md border text-xs font-semibold transition-colors ${
            saved
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-border bg-card text-foreground hover:border-primary/40"
          }`}
        >
          <BookMarked className="h-4 w-4" />
          <span>{saved ? "Saved" : "Save"}</span>
        </button>
      </div>

      {/* Subject Identity + Underline Tabs */}
      <div className="mx-auto max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-2 space-y-3.5">
        <div className="flex items-center gap-3">
          <SubjectEmblem name={name} code={code} mode={mode} size="lg" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-border bg-card px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-foreground">
              {code}
            </span>
            <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {modeMeta}
            </span>
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="text-[26px] font-bold leading-[1.12] tracking-tight text-foreground">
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
                className={`relative pb-3 text-sm shrink-0 transition-colors min-h-[44px] ${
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
