import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import {
  fetchPublicSemesters,
  fetchPublicSubjectsBySemester,
  normalizeSubjectMode,
  type Semester,
  type Subject,
  type SubjectMode,
} from "@/lib/public-rest";
import { getSubjectMonogram, isAppCompanionMode } from "@/lib/app-mode";
import { getStudentProfile, updateStudentProfile } from "@/lib/app-profile";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Search,
  X,
} from "@/components/icons";

function getToneStyle(mode: SubjectMode): React.CSSProperties {
  if (mode === "integrated") {
    return { backgroundColor: "var(--tone-sand, #F5F1EA)", color: "var(--tone-sand-ink, #6B4E16)" };
  }
  if (mode === "lab") {
    return { backgroundColor: "var(--tone-slate, #EEF1F5)", color: "var(--tone-slate-ink, #334155)" };
  }
  return { backgroundColor: "var(--tone-sage, #EAF2FE)", color: "var(--tone-sage-ink, #1D4ED8)" };
}

/**
 * Screen 04 - Semester Subject Catalogue.
 * Grouped Theory / Integrated / Lab sections using real curriculum ordering.
 */
export default function CoursesExplorer() {
  const appMode = isAppCompanionMode();
  const initialProfile = getStudentProfile();
  const [selectedSemId, setSelectedSemId] = useState<number | "all">(
    initialProfile.activeSemesterId ?? "all"
  );
  const [modeFilter, setModeFilter] = useState<SubjectMode | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [semPickerOpen, setSemPickerOpen] = useState(false);

  const { data: semesters = [], isLoading: loadingSems } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    if (selectedSemId === "all" && semesters.length > 0) {
      const target =
        semesters.find((s) => s.id === initialProfile.activeSemesterId) ||
        semesters.find((s) => s.order === 5) ||
        semesters[0];
      if (target) setSelectedSemId(target.id);
    }
  }, [semesters, selectedSemId, initialProfile.activeSemesterId]);

  const activeSem = useMemo(
    () =>
      selectedSemId === "all"
        ? null
        : semesters.find((s) => s.id === selectedSemId) || null,
    [semesters, selectedSemId]
  );

  const { data: allSubjects = [], isLoading: loadingSubjects } = useQuery<Subject[]>({
    queryKey: ["explorer-all-subjects", semesters.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (semesters.length === 0) return [];
      const res = await Promise.allSettled(
        semesters.map((sem) => fetchPublicSubjectsBySemester(sem.id, sem.order))
      );
      const merged: Subject[] = [];
      for (const r of res) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) {
          merged.push(...r.value);
        }
      }
      return Array.from(new Map(merged.map((s) => [s.id, s])).values());
    },
    enabled: semesters.length > 0,
    staleTime: 10 * 60 * 1000,
  });

  const cleanSearch = searchQuery.trim().toLowerCase();

  const filteredSubjects = useMemo(() => {
    return allSubjects.filter((sub) => {
      if (selectedSemId !== "all" && sub.semester_id !== selectedSemId) {
        return false;
      }
      const mode = normalizeSubjectMode(sub);
      if (modeFilter !== "all" && mode !== modeFilter) {
        return false;
      }
      if (cleanSearch) {
        return (
          sub.name.toLowerCase().includes(cleanSearch) ||
          sub.code.toLowerCase().includes(cleanSearch)
        );
      }
      return true;
    });
  }, [allSubjects, selectedSemId, modeFilter, cleanSearch]);

  const grouped = useMemo(() => {
    const theory: Subject[] = [];
    const integrated: Subject[] = [];
    const lab: Subject[] = [];
    for (const s of filteredSubjects) {
      const m = normalizeSubjectMode(s);
      if (m === "integrated") integrated.push(s);
      else if (m === "lab") lab.push(s);
      else theory.push(s);
    }
    return { theory, integrated, lab };
  }, [filteredSubjects]);

  const semShortLabel = activeSem ? `Sem ${activeSem.order}` : "All sems";

  const renderGroup = (title: string, items: Subject[], mode: SubjectMode) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2">
        <h2 className="text-[14px] font-bold text-foreground px-0.5">{title}</h2>
        <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((sub) => {
            const semOrder = semesters.find((s) => s.id === sub.semester_id)?.order;
            const desc =
              mode === "integrated"
                ? "Notes + lab"
                : mode === "lab"
                  ? "Practical lab"
                  : semOrder
                    ? `Sem ${semOrder} · Theory`
                    : "Theory";
            return (
              <Link
                key={sub.id}
                to={`/subject/${sub.id}`}
                className="flex items-center gap-3.5 px-3.5 py-3 min-h-[60px] hover:bg-muted/50 active:bg-muted transition-colors"
              >
                <span
                  style={getToneStyle(mode)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded text-[11px] font-bold tracking-tight"
                >
                  {getSubjectMonogram(sub.name, sub.code)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-foreground leading-snug truncate">
                    {sub.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {sub.code} · {desc}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Subjects · NOTESCSBS"
        description="Browse all CSBS semesters, filter Theory, Integrated, and Lab courses, and search academic materials."
        canonicalPath="/courses"
      />
      <Header />

      <main className="flex-1 mx-auto w-full max-w-2xl px-5 pt-5 pb-24 space-y-5">
        {/* Top Row: Course catalog + Title + Semester Switcher Pill */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Course catalog
            </p>
            <h1 className="text-[28px] font-bold tracking-tight leading-tight mt-0.5">
              Subjects
            </h1>
            {!loadingSubjects && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {filteredSubjects.length}{" "}
                {filteredSubjects.length === 1 ? "course" : "courses"}{" "}
                {activeSem ? `in ${activeSem.name}` : "across all semesters"}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSemPickerOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground border border-border/70 shrink-0 min-h-[36px] mt-3"
          >
            <span>{semShortLabel}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Inline Subject Filter Input */}
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find a subject"
            className="h-11 pl-10 pr-10 rounded-md bg-card border-border text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Mode Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
          {(
            [
              { key: "all", label: "All" },
              { key: "theory", label: "Theory" },
              { key: "integrated", label: "Integrated" },
              { key: "lab", label: "Lab" },
            ] as const
          ).map((m) => {
            const active = modeFilter === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setModeFilter(m.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors min-h-[34px] ${
                  active
                    ? "bg-secondary text-secondary-foreground border-primary/40"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            );
          })}
          {appMode && (
            <Link
              to="/search"
              className="ml-auto px-3 py-1.5 rounded-full text-xs font-semibold text-primary shrink-0 hover:underline"
            >
              Search files →
            </Link>
          )}
        </div>

        {/* Grouped Subject Catalogue */}
        {loadingSems || loadingSubjects ? (
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[60px] rounded-md" />
            ))}
          </div>
        ) : filteredSubjects.length > 0 ? (
          <div className="space-y-6">
            {renderGroup("Theory", grouped.theory, "theory")}
            {renderGroup("Integrated · theory + lab", grouped.integrated, "integrated")}
            {renderGroup("Practical laboratories", grouped.lab, "lab")}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-border bg-card p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">No matching courses</p>
            <p className="text-xs text-muted-foreground">
              Try switching semester or clearing your filter.
            </p>
          </div>
        )}
      </main>

      {/* Semester Picker Dialog */}
      <Dialog open={semPickerOpen} onOpenChange={setSemPickerOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Choose semester</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setSelectedSemId("all");
                setSemPickerOpen(false);
              }}
              className={`col-span-2 flex items-center justify-between rounded-md border px-3.5 py-2.5 text-xs font-semibold min-h-[44px] ${
                selectedSemId === "all"
                  ? "border-primary bg-secondary text-foreground"
                  : "border-border bg-card text-foreground"
              }`}
            >
              <span>All available semesters</span>
              {selectedSemId === "all" && <Check className="h-3.5 w-3.5 text-primary" />}
            </button>
            {semesters.map((sem) => {
              const active = selectedSemId === sem.id;
              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => {
                    setSelectedSemId(sem.id);
                    updateStudentProfile({
                      activeSemesterId: sem.id,
                      activeSemesterOrder: sem.order,
                      activeSemesterName: sem.name,
                      onboardingDone: true,
                    });
                    setSemPickerOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-md border px-3.5 py-2.5 text-xs font-semibold min-h-[44px] ${
                    active
                      ? "border-primary bg-secondary text-foreground"
                      : "border-border bg-card text-foreground"
                  }`}
                >
                  <span>{sem.name}</span>
                  {active && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
