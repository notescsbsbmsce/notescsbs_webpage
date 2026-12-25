import { Footer } from "@/components/Footer";
import { Header as WebsiteHeader } from "@/components/Header";
import { isAppCompanionMode as inCompanion } from "@/lib/app-mode";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SEOHead } from "@/components/SEOHead";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchPublicSemesters,
  fetchPublicSubjectById,
  fetchPublicSubjectsBySemester,
  isSyllabusResource,
  normalizeSubjectMode,
  type Resource,
  type Semester,
  type Subject,
} from "@/lib/public-rest";
import { SubjectEmblem } from "@/components/subject/SubjectEmblem";
import { getStudentProfile } from "@/lib/app-profile";
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Info,
  Search,
  X,
} from "@/components/icons";

type TypeFilter = "all" | "notes" | "pyq" | "lab" | "syllabus" | "books";

interface IndexedResource {
  id: number;
  title: string;
  type: string;
  unit: string | null;
  year: number | null;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  semesterId: number;
}

function toSectionParam(type: string, title = ""): string {
  if (isSyllabusResource({ type, title })) return "syllabus";
  if (type === "lab") return "lab";
  if (type === "book") return "books";
  if (["cie1", "cie2", "cie3", "see"].includes(type)) return "pyq";
  return "notes";
}

function matchesType(type: string, title: string, filter: TypeFilter): boolean {
  if (filter === "all") return true;
  if (filter === "syllabus") return isSyllabusResource({ type, title });
  if (filter === "notes") return type === "notes";
  if (filter === "lab") return type === "lab";
  if (filter === "books") return type === "book" && !isSyllabusResource({ type, title });
  return ["cie1", "cie2", "cie3", "see"].includes(type);
}

function formatTypeLabel(type: string, title = ""): string {
  if (isSyllabusResource({ type, title })) return "Syllabus";
  switch (type) {
    case "cie1": return "CIE 1";
    case "cie2": return "CIE 2";
    case "cie3": return "CIE 3";
    case "see": return "SEE";
    case "book": return "Book / QB";
    case "lab": return "Lab";
    default: return "Notes";
  }
}

/**
 * Screen 08 - Global Search.
 * Fast indexed metadata search across semesters, subjects, and resources (zero AI claims).
 */
export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const profile = getStudentProfile();

  const initialType = (searchParams.get("type") as TypeFilter) || "all";
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [semScope, setSemScope] = useState<"active" | "all">(
    profile.activeSemesterId ? "active" : "all"
  );
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(
    ["all", "notes", "pyq", "lab", "syllabus", "books"].includes(initialType) ? initialType : "all"
  );
  const [unitFilter, setUnitFilter] = useState<string>("all");

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  const activeSem = useMemo(
    () => semesters.find((s) => s.id === profile.activeSemesterId) || null,
    [semesters, profile.activeSemesterId]
  );

  const { data: allSubjects = [], isLoading: loadingSubjects } = useQuery<Subject[]>({
    queryKey: ["explorer-all-subjects", semesters.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (semesters.length === 0) return [];
      const res = await Promise.allSettled(
        semesters.map((s) => fetchPublicSubjectsBySemester(s.id, s.order))
      );
      const merged: Subject[] = [];
      for (const r of res) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) merged.push(...r.value);
      }
      return Array.from(new Map(merged.map((s) => [s.id, s])).values());
    },
    enabled: semesters.length > 0,
    staleTime: 10 * 60 * 1000,
  });

  const scopedSubjects = useMemo(() => {
    if (semScope === "active" && activeSem) {
      return allSubjects.filter((s) => s.semester_id === activeSem.id);
    }
    return allSubjects;
  }, [allSubjects, semScope, activeSem]);

  // Fetch metadata for scoped subjects (lightweight cached queries)
  const { data: resources = [], isFetching: loadingResources } = useQuery<IndexedResource[]>({
    queryKey: ["search-resources-index", scopedSubjects.map((s) => s.id).join(",")],
    queryFn: async () => {
      const slice = scopedSubjects.slice(0, 18);
      const results = await Promise.allSettled(
        slice.map((sub) => fetchPublicSubjectById(sub.id))
      );
      const items: IndexedResource[] = [];
      results.forEach((res) => {
        if (res.status !== "fulfilled" || !res.value) return;
        const sub = res.value;
        (sub.resources || []).forEach((r: Resource) => {
          items.push({
            id: r.id,
            title: r.title,
            type: r.type,
            unit: r.unit,
            year: r.year,
            subjectId: sub.id,
            subjectName: sub.name,
            subjectCode: sub.code,
            semesterId: sub.semester_id,
          });
        });
      });
      return items;
    },
    enabled: scopedSubjects.length > 0,
    staleTime: 10 * 60 * 1000,
  });

  const cleanQuery = query.trim().toLowerCase();

  const matchingSubjects = useMemo(() => {
    if (!cleanQuery && typeFilter !== "all") return [];
    return scopedSubjects
      .filter((s) => {
        if (!cleanQuery) return true;
        return (
          s.name.toLowerCase().includes(cleanQuery) ||
          s.code.toLowerCase().includes(cleanQuery)
        );
      })
      .slice(0, 6);
  }, [scopedSubjects, cleanQuery, typeFilter]);

  const matchingResources = useMemo(() => {
    return resources
      .filter((r) => {
        if (!matchesType(r.type, r.title, typeFilter)) return false;
        if (unitFilter !== "all") {
          const u = (r.unit || "").toLowerCase();
          if (!u.includes(unitFilter)) return false;
        }
        if (!cleanQuery) return true;
        return (
          r.title.toLowerCase().includes(cleanQuery) ||
          r.subjectName.toLowerCase().includes(cleanQuery) ||
          r.subjectCode.toLowerCase().includes(cleanQuery) ||
          (r.unit || "").toLowerCase().includes(cleanQuery) ||
          formatTypeLabel(r.type, r.title).toLowerCase().includes(cleanQuery)
        );
      })
      .slice(0, 30);
  }, [resources, typeFilter, unitFilter, cleanQuery]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <SEOHead
        title="Search Resources · NOTESCSBS"
        description="Search notes, question papers, labs, and textbooks by subject code, title, or unit."
        canonicalPath="/search"
      />

      {/* Minimal Sub-page Top Bar */}
      {inCompanion() ? (<header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground">
            {activeSem && semScope === "active" ? `Sem ${activeSem.order}` : "All semesters"}
          </span>
        </div>
      </header>) : <WebsiteHeader />}

      <main className="mx-auto max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-16 space-y-5">
        <h1 className="text-[28px] font-bold tracking-tight leading-tight">
          Search resources
        </h1>

        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <Input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Title, subject code, unit, or paper type"
            className="h-12 pl-10 pr-10 rounded-md bg-card border-border text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {activeSem && (
            <button
              type="button"
              onClick={() => setSemScope((prev) => (prev === "active" ? "all" : "active"))}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border shrink-0 min-h-[38px] transition-colors ${
                semScope === "active"
                  ? "bg-primary/14 text-primary border-primary/35"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {semScope === "active" ? `Sem ${activeSem.order}` : "All sems"}
            </button>
          )}
          {(
            [
              { key: "all", label: "All types" },
              { key: "notes", label: "Notes" },
              { key: "pyq", label: "PYQs" },
              { key: "lab", label: "Lab" },
              { key: "syllabus", label: "Syllabus" },
              { key: "books", label: "Books" },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTypeFilter(t.key)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border shrink-0 min-h-[38px] transition-colors ${
                typeFilter === t.key
                  ? "bg-primary/14 text-primary border-primary/35"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
          <select
            aria-label="Filter by unit"
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="h-[38px] rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground shrink-0"
          >
            <option value="all">Unit</option>
            {["1", "2", "3", "4", "5"].map((u) => (
              <option key={u} value={u}>
                Unit {u}
              </option>
            ))}
          </select>
        </div>

        {/* Matching Subjects */}
        {matchingSubjects.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[13px] font-bold text-foreground">
              Matching {matchingSubjects.length === 1 ? "subject" : "subjects"}
            </h2>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {matchingSubjects.map((sub) => {
                const semOrder = semesters.find((s) => s.id === sub.semester_id)?.order;
                const mode = normalizeSubjectMode(sub);
                return (
                  <Link
                    key={sub.id}
                    to={`/subject/${sub.id}`}
                    className="flex items-center gap-3 px-3.5 py-3 min-h-[62px] hover:bg-muted/50 transition-colors"
                  >
                    <SubjectEmblem name={sub.name} code={sub.code} mode={mode} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground line-clamp-2">
                        {sub.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {sub.code}
                        {semOrder ? ` · Semester ${semOrder}` : ""}
                      </p>
                    </div>
                    <span className="study-go"><ChevronRight className="h-4 w-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Resources List */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-bold text-foreground">Resources</h2>
            <span className="text-[11px] text-muted-foreground">
              {matchingResources.length} shown
            </span>
          </div>

          {loadingSubjects || (loadingResources && matchingResources.length === 0) ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-md" />
              ))}
            </div>
          ) : matchingResources.length > 0 ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {matchingResources.map((r) => (
                <Link
                  key={r.id}
                  to={`/subject/${r.subjectId}?section=${toSectionParam(r.type, r.title)}&resource=${encodeURIComponent(String(r.id))}`}
                  className="flex items-center gap-3 px-3.5 py-3 min-h-[58px] hover:bg-muted/50 transition-colors"
                >
                  <span
                    style={
                      ["cie1", "cie2", "cie3", "see"].includes(r.type)
                        ? {
                            backgroundColor: "var(--tone-sand, #F5F1EA)",
                            color: "var(--tone-sand-ink, #6B4E16)",
                          }
                        : {
                            backgroundColor: "var(--tone-sage, #EAF2FE)",
                            color: "var(--tone-sage-ink, #1D4ED8)",
                          }
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                  >
                    <FileText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground line-clamp-2">
                      {r.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {r.subjectName} · {formatTypeLabel(r.type, r.title)}
                      {r.unit ? ` · ${r.unit}` : ""}
                      {r.year ? ` · ${r.year}` : ""}
                    </p>
                  </div>
                  <span className="study-open"><span>Open</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No matching resources found. Try another keyword or switch to All sems.
            </div>
          )}
        </section>

        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span>Search titles, subject codes, units, and paper types from indexed metadata.</span>
        </p>
      </main>
      <Footer />
    </div>
  );
}
