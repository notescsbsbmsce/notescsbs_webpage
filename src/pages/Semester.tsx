import { CatalogError } from "./NotFound";
import { useEffect, useMemo, useState } from "react";
import { useParams, Link as RouterLink, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { SEOHead, buildBreadcrumbJsonLd } from "@/components/SEOHead";
import { buildCollectionPageSchema } from "@/config/seo-schemas";
import { SEMESTER_SEO, getSubjectsBySemester } from "@/config/seo-data";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPublicSemesterById, fetchPublicSubjectsBySemester, normalizeSubjectMode, type Semester as SemesterRecord } from "@/lib/public-rest";
import { APP_LIBRARY_EVENT, getSavedSubjects, toggleSavedSubject } from "@/lib/app-bookmarks";
import { isAppCompanionMode } from "@/lib/app-mode";
import { Header } from "@/components/Header";
import { SubjectEmblem } from "@/components/subject/SubjectEmblem";
import { Skeleton } from "@/components/ui/skeleton";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  BookMarked, 
  FlaskConical, 
  Layers,
  Database,
  Cpu,
  Globe,
  Leaf,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  Search,
  X
} from "@/components/icons";

// Helper to get icons for subjects based on name/code
const getSubjectIcon = (name: string, isLab: boolean) => {
  const n = name.toLowerCase();
  if (isLab) return <FlaskConical className="h-5 w-5" />;
  if (n.includes("math")) return <Layers className="h-5 w-5" />;
  if (n.includes("database") || n.includes("dbms")) return <Database className="h-5 w-5" />;
  if (n.includes("operating") || n.includes("system")) return <Cpu className="h-5 w-5" />;
  if (n.includes("network")) return <Globe className="h-5 w-5" />;
  if (n.includes("environment")) return <Leaf className="h-5 w-5" />;
  if (n.includes("constitution") || n.includes("india")) return <ShieldCheck className="h-5 w-5" />;
  return <BookMarked className="h-5 w-5" />;
};

const Semester = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const semesterId = id && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : 0;
  const isNativeApp = isAppCompanionMode();

  // Resolve semester immediately from hydrated ["semesters"] list cache when navigating from Home
  const cachedSemesterList = queryClient.getQueryData<SemesterRecord[]>(["semesters"]);
  const seededSemester = cachedSemesterList?.find((s) => s.id === semesterId);
  const seededUpdatedAt = seededSemester
    ? queryClient.getQueryState(["semesters"])?.dataUpdatedAt
    : undefined;

  const { data: semester, error: catalogError, isLoading: semesterLoading } = useQuery({
    enabled: !!semesterId,
    queryKey: ["semester", semesterId],
    queryFn: () => fetchPublicSemesterById(semesterId),
    initialData: seededSemester,
    initialDataUpdatedAt: seededUpdatedAt,
    staleTime: 10 * 60 * 1000,
  });

  const { data: subjects, error: subjectsError, isLoading: subjectsLoading } = useQuery({
    queryKey: ["subjects", semesterId],
    queryFn: async () => {
      if (!semester) return [];
      return await fetchPublicSubjectsBySemester(semesterId, semester.order);
    },
    enabled: !!semester,
    staleTime: 10 * 60 * 1000,
  });

  const [savedIds, setSavedIds] = useState<Set<number>>(
    () => new Set(getSavedSubjects().map((s) => s.id))
  );
  const [subjectSearch, setSubjectSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState<"all" | "theory" | "integrated" | "lab" | "saved">("all");

  useEffect(() => {
    const sync = () => setSavedIds(new Set(getSavedSubjects().map((s) => s.id)));
    window.addEventListener(APP_LIBRARY_EVENT, sync);
    if (isNativeApp) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
        <SEOHead
          title={semester ? `${semester.name} · NOTESCSBS` : "Semester · NOTESCSBS"}
          description="Subjects and study resources for your selected CSBS semester."
          canonicalPath={`/semester/${id}`}
        />
        <Header />
        <main className="flex-1 mx-auto w-full max-w-2xl px-5 pt-5 pb-24 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Course catalog
              </p>
              <h1 className="text-[28px] font-bold tracking-tight leading-tight mt-0.5">
                {semester?.name || `Semester ${semNumber}`}
              </h1>
            </div>
            <RouterLink
              to="/courses"
              className="inline-flex items-center rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 shrink-0 mt-2 transition-colors"
            >
              All semesters
            </RouterLink>
          </div>

          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
            <Input
              type="search"
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              placeholder="Find a subject"
              className="h-11 pl-10 pr-10 rounded-md bg-card border-border text-sm"
            />
            {subjectSearch && (
              <button
                type="button"
                onClick={() => setSubjectSearch("")}
                aria-label="Clear filter"
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[60px] rounded-md" />
              ))}
            </div>
          ) : filteredSubjects.length > 0 ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {filteredSubjects.map((sub) => {
                const mode = normalizeSubjectMode(sub);
                return (
                  <RouterLink
                    key={sub.id}
                    to={`/subject/${sub.id}`}
                    className="flex items-center gap-3.5 px-3.5 py-3 min-h-[64px] hover:bg-muted/50 transition-colors"
                  >
                    <SubjectEmblem name={sub.name} code={sub.code} mode={mode} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{sub.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {sub.code} · {mode === "integrated" ? "Theory + lab" : mode === "lab" ? "Lab" : "Theory"}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary/75 text-foreground/75">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </RouterLink>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No subjects match this filter.
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return () => window.removeEventListener(APP_LIBRARY_EVENT, sync);
  }, []);

  const isLoading = semesterLoading || subjectsLoading;

  const filteredSubjects = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (isNativeApp) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
        <SEOHead
          title={semester ? `${semester.name} · NOTESCSBS` : "Semester · NOTESCSBS"}
          description="Subjects and study resources for your selected CSBS semester."
          canonicalPath={`/semester/${id}`}
        />
        <Header />
        <main className="flex-1 mx-auto w-full max-w-2xl px-5 pt-5 pb-24 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Course catalog
              </p>
              <h1 className="text-[28px] font-bold tracking-tight leading-tight mt-0.5">
                {semester?.name || `Semester ${semNumber}`}
              </h1>
            </div>
            <RouterLink
              to="/courses"
              className="inline-flex items-center rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 shrink-0 mt-2 transition-colors"
            >
              All semesters
            </RouterLink>
          </div>

          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
            <Input
              type="search"
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              placeholder="Find a subject"
              className="h-11 pl-10 pr-10 rounded-md bg-card border-border text-sm"
            />
            {subjectSearch && (
              <button
                type="button"
                onClick={() => setSubjectSearch("")}
                aria-label="Clear filter"
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[60px] rounded-md" />
              ))}
            </div>
          ) : filteredSubjects.length > 0 ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {filteredSubjects.map((sub) => {
                const mode = normalizeSubjectMode(sub);
                return (
                  <RouterLink
                    key={sub.id}
                    to={`/subject/${sub.id}`}
                    className="flex items-center gap-3.5 px-3.5 py-3 min-h-[64px] hover:bg-muted/50 transition-colors"
                  >
                    <SubjectEmblem name={sub.name} code={sub.code} mode={mode} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{sub.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {sub.code} · {mode === "integrated" ? "Theory + lab" : mode === "lab" ? "Lab" : "Theory"}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary/75 text-foreground/75">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </RouterLink>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No subjects match this filter.
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return (subjects || []).filter((s) => {
      const mode = normalizeSubjectMode(s);
      if (subjectFilter === "saved" && !savedIds.has(s.id)) return false;
      if (
        subjectFilter !== "all" &&
        subjectFilter !== "saved" &&
        mode !== subjectFilter
      ) {
        return false;
      }
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [subjects, subjectSearch, subjectFilter, savedIds]);

  const theorySubjects = filteredSubjects.filter((s) => normalizeSubjectMode(s) === "theory");
  const integratedSubjects = filteredSubjects.filter((s) => normalizeSubjectMode(s) === "integrated");
  const labSubjects = filteredSubjects.filter((s) => normalizeSubjectMode(s) === "lab");

  // Extract semester number for display
  const semNumber = semester?.name.match(/\d+/)?.[0] || "";

  if (catalogError || subjectsError) return <CatalogError error={catalogError || subjectsError} />;
  if (!isLoading && !semester) return <CatalogError />;

  if (isNativeApp) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
        <SEOHead
          title={semester ? `${semester.name} · NOTESCSBS` : "Semester · NOTESCSBS"}
          description="Subjects and study resources for your selected CSBS semester."
          canonicalPath={`/semester/${id}`}
        />
        <Header />
        <main className="flex-1 mx-auto w-full max-w-2xl px-5 pt-5 pb-24 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Course catalog
              </p>
              <h1 className="text-[28px] font-bold tracking-tight leading-tight mt-0.5">
                {semester?.name || `Semester ${semNumber}`}
              </h1>
            </div>
            <RouterLink
              to="/courses"
              className="inline-flex items-center rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 shrink-0 mt-2 transition-colors"
            >
              All semesters
            </RouterLink>
          </div>

          <div className="relative flex items-center">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
            <Input
              type="search"
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              placeholder="Find a subject"
              className="h-11 pl-10 pr-10 rounded-md bg-card border-border text-sm"
            />
            {subjectSearch && (
              <button
                type="button"
                onClick={() => setSubjectSearch("")}
                aria-label="Clear filter"
                className="absolute right-2.5 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[60px] rounded-md" />
              ))}
            </div>
          ) : filteredSubjects.length > 0 ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {filteredSubjects.map((sub) => {
                const mode = normalizeSubjectMode(sub);
                return (
                  <RouterLink
                    key={sub.id}
                    to={`/subject/${sub.id}`}
                    className="flex items-center gap-3.5 px-3.5 py-3 min-h-[64px] hover:bg-muted/50 transition-colors"
                  >
                    <SubjectEmblem name={sub.name} code={sub.code} mode={mode} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">{sub.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {sub.code} · {mode === "integrated" ? "Theory + lab" : mode === "lab" ? "Lab" : "Theory"}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary/75 text-foreground/75">
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </RouterLink>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
              No subjects match this filter.
            </div>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/30 selection:text-primary transition-colors duration-300">
      <SEOHead
        title={`Semester ${semNumber} - CSBS Notes, PYQs & Study Material | BMSCE NOTESCSBS`}
        description={`Access all Semester ${semNumber} CSBS subjects at BMSCE - lecture notes, CIE question papers, SEE papers, and textbooks. ${theorySubjects.map(s => s.name).join(', ')}.`}
        canonicalPath={`/semester/${id}`}
        keywords={`semester ${semNumber} notes, bmsce csbs semester ${semNumber}, vtu csbs sem ${semNumber}, ${theorySubjects.map(s => s.name.toLowerCase()).join(', ')} notes`}
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: `Semester ${semNumber}`, path: `/semester/${id}` }
          ]),
          ...(SEMESTER_SEO[semesterId] ? [
            buildCollectionPageSchema({
              name: `Semester ${semNumber} - CSBS Notes BMSCE`,
              description: SEMESTER_SEO[semesterId]?.description || '',
              path: `/semester/${id}`,
              items: theorySubjects.map(s => ({
                name: `${s.name} (${s.code})`,
                url: `https://notescsbs.vercel.app/subject/${s.id}`
              }))
            }),
          ] : [])
        ]}
      />
      <Header />
      
      <main className="flex-1 container mx-auto px-4 sm:px-6 py-8 sm:py-12 max-w-7xl">
        {/* Breadcrumb & Back Button */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 mb-6 sm:mb-10">
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-xl h-9 px-3.5 group bg-muted/20 border-border hover:bg-primary/10 transition-all font-bold gap-1.5 shrink-0"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back</span>
          </Button>

          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-widest uppercase text-muted-foreground whitespace-nowrap">
            <RouterLink to="/" className="hover:text-primary transition-colors whitespace-nowrap">Home</RouterLink>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-foreground font-black whitespace-nowrap">{semester?.name || `Semester ${semNumber}`}</span>
          </nav>
        </div>

        {/* Hero Section */}
        <header className="mb-8 sm:mb-10">
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold mb-3 sm:mb-4 tracking-tight text-foreground leading-[1.05]">
            Semester <span className="text-primary">{semNumber}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
            {isNativeApp ? "Academic Excellence. Curated BMSCE resources, verified by the council." : "Choose a subject for notes, labs and exam papers."}
          </p>
        </header>

        {/* Subject Search & Filters */}
        {!isLoading && subjects && subjects.length > 0 && (
          <div className="mb-10 space-y-3">
            <div className="relative flex items-center max-w-md">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
              <Input
                type="search"
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder="Filter subjects by name or code..."
                className="h-11 pl-10 pr-10 rounded-2xl bg-card border-border text-sm"
              />
              {subjectSearch && (
                <button
                  type="button"
                  onClick={() => setSubjectSearch("")}
                  aria-label="Clear subject filter"
                  className="absolute right-3 p-1 rounded-full text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: "all", label: "All Subjects" },
                  { key: "theory", label: "Theory" },
                  { key: "integrated", label: "Integrated" },
                  { key: "lab", label: "Labs" },
                  { key: "saved", label: "Saved" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSubjectFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    subjectFilter === tab.key
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-12">
            <Skeleton className="h-8 w-48 bg-white/5" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 rounded-3xl bg-white/5" />)}
            </div>
          </div>
        ) : (
          <div className="space-y-24">
            {(!subjects || subjects.length === 0) ? (
              <div className="py-24 text-center rounded-[40px] border border-dashed border-border bg-card/40">
                <p className="text-lg font-bold text-foreground">No subjects found for this semester yet.</p>
                <p className="text-sm text-muted-foreground mt-2">Check back later or return to the homepage.</p>
              </div>
            ) : filteredSubjects.length === 0 && (
              <div className="py-16 text-center rounded-3xl border border-dashed border-border bg-card/40 space-y-3">
                <p className="text-base font-bold text-foreground">No subjects match your current filter.</p>
                <Button
                  type="button"
                  variant="tonal"
                  size="sm"
                  onClick={() => {
                    setSubjectSearch("");
                    setSubjectFilter("all");
                  }}
                  className="rounded-md h-9 px-4"
                >
                  Reset Filters
                </Button>
              </div>
            )}

            {/* Theory Subjects */}
            {theorySubjects.length > 0 && (
            <section>
              <div className="flex items-center justify-between gap-3 mb-8 border-b border-primary/20 pb-3">
                <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-foreground">Theory Subjects</h2>
                <span className="px-2.5 py-1 rounded-full bg-muted text-[10px] font-bold tracking-wider text-muted-foreground uppercase shrink-0">{theorySubjects.length} Courses</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {theorySubjects.map((subject) => (
                  <RouterLink 
                    key={subject.id} 
                    to={`/subject/${subject.id}`}
                    className="group relative p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-card border border-border hover:border-primary/40 hover:shadow-2xl transition-all flex flex-col justify-between overflow-hidden"
                  >
                    {/* Hover Glow */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-6">
                        <span className="text-[10px] font-bold text-muted-foreground tracking-widest uppercase">{subject.code}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleSavedSubject({
                                id: subject.id,
                                name: subject.name,
                                code: subject.code,
                                semesterId,
                                mode: normalizeSubjectMode(subject),
                              });
                            }}
                            aria-label={savedIds.has(subject.id) ? "Remove bookmark" : "Save subject"}
                            className={`p-1.5 rounded-lg transition-colors ${
                              savedIds.has(subject.id)
                                ? "bg-primary/15 text-primary"
                                : "text-muted-foreground/60 hover:text-primary hover:bg-primary/10"
                            }`}
                          >
                            <BookMarked className="h-4 w-4" />
                          </button>
                          <div className="text-muted-foreground group-hover:text-primary transition-colors">
                            {getSubjectIcon(subject.name, false)}
                          </div>
                        </div>
                      </div>
                      <h3 className="text-xl md:text-2xl font-bold leading-tight mb-8 group-hover:text-primary transition-colors text-foreground">
                        {subject.name}
                      </h3>
                    </div>
                    
                    <div className="relative z-10 flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-full bg-muted text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Core Theory</span>
                      <span className="px-3 py-1 rounded-full bg-muted text-[9px] font-black text-muted-foreground uppercase tracking-widest font-sans">Unit I-V</span>
                    </div>
                  </RouterLink>
                ))}
              </div>
            </section>
            )}

            {integratedSubjects.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-10 border-b border-indigo-500/20 pb-4">
                  <h2 className="text-2xl md:text-3xl font-black italic font-serif text-indigo-500">Integrated Subjects (Lab + Theory)</h2>
                  <span className="text-[10px] font-black tracking-[0.2em] text-muted-foreground uppercase">{integratedSubjects.length} Integrated Courses</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {integratedSubjects.map((subject) => (
                    <RouterLink
                      key={subject.id}
                      to={`/subject/${subject.id}`}
                      className="group relative p-6 sm:p-8 rounded-2xl sm:rounded-3xl bg-card border-l-4 border-l-indigo-500 border border-border hover:border-indigo-500/40 hover:shadow-2xl transition-all flex flex-col justify-between overflow-hidden"
                    >
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-6">
                          <span className="text-[10px] font-bold text-indigo-500 tracking-widest uppercase">{subject.code}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                toggleSavedSubject({
                                  id: subject.id,
                                  name: subject.name,
                                  code: subject.code,
                                  semesterId,
                                  mode: normalizeSubjectMode(subject),
                                });
                              }}
                              aria-label={savedIds.has(subject.id) ? "Remove bookmark" : "Save subject"}
                              className={`p-1.5 rounded-lg transition-colors ${
                                savedIds.has(subject.id)
                                  ? "bg-indigo-500/15 text-indigo-500"
                                  : "text-muted-foreground/60 hover:text-indigo-500 hover:bg-indigo-500/10"
                              }`}
                            >
                              <BookMarked className="h-4 w-4" />
                            </button>
                            <div className="text-indigo-500/70 group-hover:text-indigo-500 transition-colors">
                              <Layers className="h-5 w-5" />
                            </div>
                          </div>
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold leading-tight mb-8 group-hover:text-indigo-500 transition-colors text-foreground">
                          {subject.name}
                        </h3>
                      </div>

                      <div className="relative z-10 flex flex-wrap gap-2">
                        <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-[9px] font-bold text-indigo-500 uppercase tracking-widest">Integrated</span>
                        <span className="px-3 py-1 rounded-full bg-muted text-[9px] font-black text-muted-foreground uppercase tracking-widest font-sans">Theory + Lab</span>
                      </div>
                    </RouterLink>
                  ))}
                </div>
              </section>
            )}

            {labSubjects.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-10 border-b border-pink-500/20 pb-4">
                <h2 className="text-2xl md:text-3xl font-black italic font-serif text-pink-accent">Practical Laboratories</h2>
                <span className="text-[10px] font-black tracking-[0.2em] text-muted-foreground uppercase">{labSubjects.length} Practical Units</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {labSubjects.map((subject) => (
                  <RouterLink 
                    key={subject.id} 
                    to={`/subject/${subject.id}`}
                    className="group flex items-center gap-4 sm:gap-6 p-5 sm:p-8 rounded-2xl sm:rounded-[40px] bg-card border-l-4 border-l-pink-accent border border-border hover:bg-muted/30 hover:shadow-2xl transition-all"
                  >
                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl sm:rounded-3xl bg-pink-accent/10 flex items-center justify-center text-pink-accent group-hover:scale-110 transition-transform shadow-xl shadow-pink-accent/5 shrink-0">
                      {getSubjectIcon(subject.name, true)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-black text-pink-accent/70 tracking-[0.2em] uppercase">{subject.code}</span>
                      <h3 className="text-xl md:text-2xl font-black group-hover:text-primary transition-colors text-foreground font-serif leading-tight mt-1">
                        {subject.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-2 font-medium opacity-60">Verified lab manual & experimental procedures.</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSavedSubject({
                          id: subject.id,
                          name: subject.name,
                          code: subject.code,
                          semesterId,
                          mode: normalizeSubjectMode(subject),
                        });
                      }}
                      aria-label={savedIds.has(subject.id) ? "Remove bookmark" : "Save subject"}
                      className={`p-2 rounded-xl transition-colors shrink-0 ${
                        savedIds.has(subject.id)
                          ? "bg-pink-500/15 text-pink-500"
                          : "text-muted-foreground/60 hover:text-pink-500 hover:bg-pink-500/10"
                      }`}
                    >
                      <BookMarked className="h-4 w-4" />
                    </button>
                  </RouterLink>
                ))}
              </div>
            </section>
            )}


          </div>
        )}
      </main>
      
      <Footer />
    </div>
  );
};

export default Semester;
