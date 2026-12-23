import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import {
  fetchPublicNotices,
  fetchPublicSemesters,
  fetchPublicSubjectsBySemester,
  getSubjectModeLabel,
  normalizeSubjectMode,
  type NoticeRecord,
  type Semester,
  type Subject,
  type SubjectMode,
} from "@/lib/public-rest";
import {
  APP_LIBRARY_EVENT,
  getSavedSubjects,
  toggleSavedSubject,
} from "@/lib/app-bookmarks";
import { getStudentProfile } from "@/lib/app-profile";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bell,
  BookMarked,
  FlaskConical,
  GraduationCap,
  Layers,
  Search,
  X,
} from "@/components/icons";

export default function CoursesExplorer() {
  const navigate = useNavigate();
  const profile = getStudentProfile();
  const [selectedSemId, setSelectedSemId] = useState<number | "all">(
    profile.activeSemesterId ?? "all"
  );
  const [modeFilter, setModeFilter] = useState<SubjectMode | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [savedIds, setSavedIds] = useState<Set<number>>(
    () => new Set(getSavedSubjects().map((s) => s.id))
  );

  useEffect(() => {
    const sync = () => setSavedIds(new Set(getSavedSubjects().map((s) => s.id)));
    window.addEventListener(APP_LIBRARY_EVENT, sync);
    return () => window.removeEventListener(APP_LIBRARY_EVENT, sync);
  }, []);

  const { data: semesters = [], isLoading: loadingSems } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    if (selectedSemId === "all" && semesters.length > 0 && profile.activeSemesterId) {
      setSelectedSemId(profile.activeSemesterId);
    }
  }, [semesters, selectedSemId, profile.activeSemesterId]);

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

  const { data: notices = [] } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 60 * 1000,
  });

  const cleanSearch = searchQuery.trim().toLowerCase();

  const filteredSubjects = useMemo(() => {
    return allSubjects.filter((sub) => {
      if (!cleanSearch && selectedSemId !== "all" && sub.semester_id !== selectedSemId) {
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

  const matchingNotices = useMemo(() => {
    if (!cleanSearch) return [];
    return notices
      .filter(
        (n) =>
          n.title.toLowerCase().includes(cleanSearch) ||
          n.type.toLowerCase().includes(cleanSearch)
      )
      .slice(0, 3);
  }, [notices, cleanSearch]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Courses & Search · NOTESCSBS"
        description="Browse all CSBS semesters, filter Theory, Integrated, and Lab courses, and search academic materials."
        canonicalPath="/courses"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-5 pb-24 max-w-4xl space-y-5">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
            All Semesters · Search &amp; Filter
          </span>
          <h1 className="text-3xl font-black tracking-tight mt-1">Course Explorer</h1>
        </div>

        {/* Global Search Input */}
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search any subject, code, or notice across Sem 1-8..."
            className="h-12 pl-10 pr-10 rounded-2xl bg-card border-border text-sm shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 p-1 rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Semester Selector Chips */}
        {!cleanSearch && semesters.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
            <button
              type="button"
              onClick={() => setSelectedSemId("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 border transition-colors ${
                selectedSemId === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border"
              }`}
            >
              All Semesters
            </button>
            {semesters.map((sem) => {
              const shortLabel = sem.name.replace(/Semester\s*/i, "Sem ");
              const active = selectedSemId === sem.id;
              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => setSelectedSemId(sem.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border"
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Subject Mode Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: "All Types" },
              { key: "theory", label: "Theory" },
              { key: "integrated", label: "Integrated" },
              { key: "lab", label: "Lab Only" },
            ] as const
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setModeFilter(m.key)}
              className={`px-3 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
                modeFilter === m.key
                  ? "bg-foreground text-background border-foreground"
                  : "bg-muted/40 text-muted-foreground border-border"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Notice Search Hits */}
        {matchingNotices.length > 0 && (
          <section className="space-y-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">
              Matching Notices
            </p>
            <div className="grid gap-2">
              {matchingNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => navigate(`/notices?notice=${n.id}`)}
                  className="p-3.5 rounded-2xl bg-card border border-amber-500/25 flex items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                      {n.type}
                    </span>
                    <p className="font-bold text-sm truncate">{n.title}</p>
                  </div>
                  <Bell className="h-4 w-4 text-amber-500 shrink-0" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Subject Results */}
        {loadingSems || loadingSubjects ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : filteredSubjects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredSubjects.map((sub) => {
              const mode = normalizeSubjectMode(sub);
              const saved = savedIds.has(sub.id);
              return (
                <Link
                  key={sub.id}
                  to={`/subject/${sub.id}`}
                  className="p-4 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                        {sub.code}
                      </span>
                      <h3 className="font-bold text-base leading-snug line-clamp-2 mt-0.5">
                        {sub.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleSavedSubject({
                          id: sub.id,
                          name: sub.name,
                          code: sub.code,
                          semesterId: sub.semester_id,
                          mode,
                        });
                      }}
                      aria-label={saved ? "Remove bookmark" : "Bookmark subject"}
                      className={`p-1.5 rounded-lg shrink-0 ${
                        saved
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:text-primary"
                      }`}
                    >
                      <BookMarked className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="text-[9px] uppercase gap-1">
                      {mode === "lab" ? (
                        <FlaskConical className="h-3 w-3" />
                      ) : mode === "integrated" ? (
                        <Layers className="h-3 w-3" />
                      ) : (
                        <GraduationCap className="h-3 w-3" />
                      )}
                      {getSubjectModeLabel(mode)}
                    </Badge>
                    <span className="text-[10px] font-semibold text-muted-foreground">
                      Sem {semesters.find((s) => s.id === sub.semester_id)?.order ?? sub.semester_id}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center rounded-3xl border border-dashed border-border">
            <p className="text-sm text-muted-foreground">No matching courses found.</p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
