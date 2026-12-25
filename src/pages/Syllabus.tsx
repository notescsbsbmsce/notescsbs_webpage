import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  fetchPublicNotices,
  fetchPublicSemesters,
  fetchPublicSemesterSyllabi,
  fetchPublicSubjectById,
  fetchPublicSubjectsBySemester,
  isSafeHttpUrl,
  isSyllabusResource,
  normalizeSubjectMode,
  type NoticeRecord,
  type Resource,
  type Semester,
  type SemesterSyllabusRecord,
  type Subject,
} from "@/lib/public-rest";
import { isAppCompanionMode } from "@/lib/app-mode";
import { getStudentProfile } from "@/lib/app-profile";
import {
  isResourceSaved,
  toggleSavedResource,
} from "@/lib/app-bookmarks";
import { downloadResourceOffline } from "@/lib/app-downloads";
import {
  FileFormatTile,
  SubjectEmblem,
} from "@/components/subject/SubjectEmblem";
import { DocumentReaderModal } from "@/components/subject/DocumentReaderModal";
import {
  getShortFileTag,
  openExternalUrl,
} from "@/components/subject/types";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileText,
  X,
} from "@/components/icons";

const UniversalFileViewer = lazy(() =>
  import("@/components/UniversalFileViewer").then((m) => ({
    default: m.UniversalFileViewer,
  }))
);

interface MasterSyllabusCardItem {
  key: string;
  title: string;
  schemeLabel: string;
  semesterId: number | null;
  semesterLabel: string;
  fileUrl: string;
  sourceKind: "semester_syllabi" | "notice";
}

interface CourseSyllabusGroup {
  subject: Subject;
  semesterLabel: string;
  items: Resource[];
}

export default function Syllabus() {
  const appMode = isAppCompanionMode();
  const navigate = useNavigate();
  const { toast } = useToast();
  const initialProfile = getStudentProfile();

  const [selectedSemId, setSelectedSemId] = useState<number | "all">(
    initialProfile.activeSemesterId ?? "all"
  );
  const [appReaderFile, setAppReaderFile] = useState<{
    id?: string;
    type?: string;
    url: string;
    title: string;
    subjectId?: number;
    subjectName: string;
    unit?: string;
  } | null>(null);
  const [webPreview, setWebPreview] = useState<{ title: string; url: string } | null>(null);
  const [, setSaveTick] = useState(0);

  const { data: semesters = [], isLoading: loadingSems } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (selectedSemId === "all" && semesters.length > 0 && initialProfile.activeSemesterId) {
      const exists = semesters.some((s) => s.id === initialProfile.activeSemesterId);
      if (exists) setSelectedSemId(initialProfile.activeSemesterId);
    }
  }, [semesters, selectedSemId, initialProfile.activeSemesterId]);

  const { data: semesterSyllabi = [], isLoading: loadingMaster } = useQuery<SemesterSyllabusRecord[]>({
    queryKey: ["semester-syllabi"],
    queryFn: fetchPublicSemesterSyllabi,
    staleTime: 2 * 60 * 1000,
  });

  const { data: notices = [] } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 60 * 1000,
  });

  const targetSemesters = useMemo(() => {
    if (selectedSemId === "all") return semesters;
    return semesters.filter((s) => s.id === selectedSemId);
  }, [semesters, selectedSemId]);

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery<Subject[]>({
    queryKey: ["syllabus-subjects", targetSemesters.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (targetSemesters.length === 0) return [];
      const results = await Promise.allSettled(
        targetSemesters.map((s) => fetchPublicSubjectsBySemester(s.id, s.order))
      );
      const merged: Subject[] = [];
      for (const r of results) {
        if (r.status === "fulfilled" && Array.isArray(r.value)) {
          merged.push(...r.value);
        }
      }
      return Array.from(new Map(merged.map((s) => [s.id, s])).values());
    },
    enabled: targetSemesters.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  const { data: courseSyllabi = [], isLoading: loadingCourse } = useQuery<CourseSyllabusGroup[]>({
    queryKey: ["syllabus-course-resources", subjects.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (subjects.length === 0) return [];
      const semMap = new Map<number, string>();
      semesters.forEach((s) => semMap.set(s.id, s.name));

      const slice = subjects.slice(0, 36);
      const results = await Promise.allSettled(
        slice.map((s) => fetchPublicSubjectById(s.id))
      );
      const groups: CourseSyllabusGroup[] = [];
      results.forEach((res) => {
        if (res.status !== "fulfilled" || !res.value) return;
        const sub = res.value;
        const matched = (sub.resources || []).filter((r) => isSyllabusResource(r));
        if (matched.length > 0) {
          groups.push({
            subject: sub,
            semesterLabel: semMap.get(sub.semester_id) || `Semester ${sub.semester_id}`,
            items: matched,
          });
        }
      });
      return groups;
    },
    enabled: subjects.length > 0,
    staleTime: 5 * 60 * 1000,
  });

  const semesterMap = useMemo(() => {
    const map = new Map<number, Semester>();
    semesters.forEach((s) => map.set(s.id, s));
    return map;
  }, [semesters]);

  const masterCards = useMemo<MasterSyllabusCardItem[]>(() => {
    const items: MasterSyllabusCardItem[] = [];

    for (const s of semesterSyllabi) {
      if (selectedSemId !== "all" && s.semester_id !== selectedSemId) continue;
      const sem = semesterMap.get(s.semester_id);
      items.push({
        key: `master-${s.id}`,
        title: s.title,
        schemeLabel: s.scheme || "Official Syllabus",
        semesterId: s.semester_id,
        semesterLabel: sem?.name || `Semester ${s.semester_id}`,
        fileUrl: s.file_url,
        sourceKind: "semester_syllabi",
      });
    }

    // Also surface any Syllabus notices cleanly (so previously uploaded circulars remain visible)
    for (const n of notices) {
      if (n.type.trim().toLowerCase() !== "syllabus" || !n.file_url) continue;
      if (!isSafeHttpUrl(n.file_url)) continue;
      if (selectedSemId !== "all") {
        const sem = semesterMap.get(selectedSemId);
        const order = sem?.order;
        if (order && !new RegExp(`sem(?:ester)?\\s*${order}\\b`, "i").test(`${n.title} ${n.description || ""}`)) {
          continue;
        }
      }
      items.push({
        key: `notice-${n.id}`,
        title: n.title,
        schemeLabel: "Notice Archive",
        semesterId: null,
        semesterLabel: "CSBS Scheme",
        fileUrl: n.file_url,
        sourceKind: "notice",
      });
    }

    return items;
  }, [semesterSyllabi, notices, selectedSemId, semesterMap]);

  if (appMode) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
        <SEOHead
          title="Syllabus · NOTESCSBS"
          description="Official semester scheme syllabi and course syllabus PDFs for BMSCE CSBS."
          canonicalPath="/syllabus"
        />

        <header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <span className="text-xs font-semibold text-muted-foreground">Syllabus</span>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-16 space-y-6">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Curriculum &amp; Scheme
            </p>
            <h1 className="text-[28px] font-bold tracking-tight leading-tight">
              Syllabus
            </h1>
            <p className="text-xs text-muted-foreground">
              Official semester booklets and course-wise unit outlines.
            </p>
          </div>

          {/* Semester Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
            <button
              type="button"
              onClick={() => setSelectedSemId("all")}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 border min-h-[38px] transition-colors ${
                selectedSemId === "all"
                  ? "bg-primary/14 text-primary border-primary/35"
                  : "bg-card text-muted-foreground border-border"
              }`}
            >
              All semesters
            </button>
            {semesters.map((sem) => (
              <button
                key={sem.id}
                type="button"
                onClick={() => setSelectedSemId(sem.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 border min-h-[38px] transition-colors ${
                  selectedSemId === sem.id
                    ? "bg-primary/14 text-primary border-primary/35"
                    : "bg-card text-muted-foreground border-border"
                }`}
              >
                Sem {sem.order}
              </button>
            ))}
          </div>

          {/* Master Semester Syllabi */}
          <section className="space-y-2.5">
            <h2 className="text-[15px] font-bold text-foreground px-0.5">
              Semester booklets
            </h2>

            {loadingSems || loadingMaster ? (
              <Skeleton className="h-24 rounded-md" />
            ) : masterCards.length > 0 ? (
              <div className="space-y-2.5">
                {masterCards.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-md border border-border bg-card p-3.5 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <FileFormatTile tag={getShortFileTag(item.fileUrl)} />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.semesterLabel} · {item.schemeLabel}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="tonal"
                      onClick={() =>
                        setAppReaderFile({
                          id: item.key,
                          type: "syllabus",
                          url: item.fileUrl,
                          title: item.title,
                          subjectName: item.semesterLabel,
                        })
                      }
                      className="w-full h-10 rounded-md text-xs font-semibold justify-between px-4"
                    >
                      <span>Open syllabus</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No master semester syllabus booklet uploaded for this filter yet.
              </div>
            )}
          </section>

          {/* Subject-Wise Syllabi */}
          <section className="space-y-2.5">
            <h2 className="text-[15px] font-bold text-foreground px-0.5">
              Subject syllabi
            </h2>

            {loadingSubjects || loadingCourse ? (
              <div className="space-y-2.5">
                <Skeleton className="h-20 rounded-md" />
                <Skeleton className="h-20 rounded-md" />
              </div>
            ) : courseSyllabi.length > 0 ? (
              <div className="space-y-3">
                {courseSyllabi.map((grp) => {
                  const mode = normalizeSubjectMode(grp.subject);
                  return (
                    <div
                      key={grp.subject.id}
                      className="rounded-md border border-border bg-card p-3.5 space-y-3"
                    >
                      <Link
                        to={`/subject/${grp.subject.id}?section=syllabus`}
                        className="flex items-center gap-3"
                      >
                        <SubjectEmblem
                          name={grp.subject.name}
                          code={grp.subject.code}
                          mode={mode}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {grp.subject.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {grp.subject.code} · {grp.semesterLabel}
                          </p>
                        </div>
                      </Link>

                      <div className="space-y-2">
                        {grp.items.map((res) => (
                          <Button
                            key={res.id}
                            type="button"
                            variant="tonal"
                            onClick={() =>
                              setAppReaderFile({
                                id: String(res.id),
                                type: res.type,
                                url: res.file_url,
                                title: res.title,
                                subjectId: grp.subject.id,
                                subjectName: grp.subject.name,
                              })
                            }
                            className="w-full h-10 rounded-md text-xs font-semibold justify-between px-4"
                          >
                            <span className="truncate">{res.title}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </Button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No course-level syllabus files uploaded for this filter yet.
              </div>
            )}
          </section>
        </main>

        <DocumentReaderModal
          file={appReaderFile}
          subjectName={appReaderFile?.subjectName || "Syllabus"}
          saved={
            appReaderFile ? isResourceSaved(String(appReaderFile.id || appReaderFile.url)) : false
          }
          onClose={() => setAppReaderFile(null)}
          onToggleSave={() => {
            if (!appReaderFile) return;
            const added = toggleSavedResource({
              id: String(appReaderFile.id || appReaderFile.url),
              title: appReaderFile.title,
              fileUrl: appReaderFile.url,
              type: "syllabus",
              subjectId: appReaderFile.subjectId || 0,
              subjectName: appReaderFile.subjectName,
            });
            setSaveTick((t) => t + 1);
            toast({ title: added ? "Saved to library" : "Removed from saved" });
          }}
          onDownload={() => {
            if (!appReaderFile) return;
            void downloadResourceOffline({
              id: String(appReaderFile.id || appReaderFile.url),
              title: appReaderFile.title,
              fileUrl: appReaderFile.url,
              type: "syllabus",
              subjectId: appReaderFile.subjectId || 0,
              subjectName: appReaderFile.subjectName,
            }).then((rec) => {
              if (rec.status === "external_only") {
                void openExternalUrl(appReaderFile.url);
              }
            });
          }}
          onShare={() => {
            if (!appReaderFile) return;
            void openExternalUrl(appReaderFile.url);
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEOHead
        title="Syllabus | Notes CSBS BMSCE"
        description="Official semester schemes and subject-wise syllabi for Computer Science and Business Systems at BMSCE."
        canonicalPath="/syllabus"
      />
      <Header />

      <main className="cs-shell flex-1 py-10 sm:py-14 space-y-10">
        <div>
          <p className="cs-label">BMSCE / CSBS</p>
          <h1 className="mt-4 mb-3">Syllabus &amp; Schemes</h1>
          <p className="text-muted-foreground max-w-2xl">
            Official semester scheme booklets and course-wise syllabus outlines organized by semester.
          </p>

          <div role="group" aria-label="Filter syllabus by semester" className="flex flex-wrap gap-2 pt-6">
            <button
              type="button"
              onClick={() => setSelectedSemId("all")}
              aria-pressed={selectedSemId === "all"}
              className="py-2 px-4 rounded-xl text-sm font-medium border bg-card hover:border-primary aria-pressed:bg-blue-600 aria-pressed:text-white aria-pressed:border-blue-600"
            >
              All Semesters
            </button>
            {semesters.map((sem) => (
              <button
                key={sem.id}
                type="button"
                onClick={() => setSelectedSemId(sem.id)}
                aria-pressed={selectedSemId === sem.id}
                className="py-2 px-4 rounded-xl text-sm font-medium border bg-card hover:border-primary aria-pressed:bg-blue-600 aria-pressed:text-white aria-pressed:border-blue-600"
              >
                {sem.name}
              </button>
            ))}
          </div>
        </div>

        {/* Semester Booklets Section */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Semester Scheme Booklets</h2>
          {loadingSems || loadingMaster ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
            </div>
          ) : masterCards.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {masterCards.map((item) => (
                <div
                  key={item.key}
                  className="p-5 rounded-xl border border-border bg-card flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-primary">
                      {item.semesterLabel} · {item.schemeLabel}
                    </span>
                    <h3 className="text-lg font-semibold leading-snug">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Button
                      type="button"
                      variant="tonal"
                      onClick={() => setWebPreview({ title: item.title, url: item.fileUrl })}
                      className="h-10 rounded-lg px-4 text-xs"
                    >
                      <FileText className="h-4 w-4" />
                      <span>Preview Syllabus</span>
                    </Button>
                    {isSafeHttpUrl(item.fileUrl) && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.open(item.fileUrl, "_blank", "noopener,noreferrer")}
                        className="h-10 rounded-lg px-3.5 text-xs gap-1.5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open Tab</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-xl border border-dashed border-border text-center text-sm text-muted-foreground">
              No master semester syllabus booklet published for this selection yet.
            </div>
          )}
        </section>

        {/* Subject-Wise Course Syllabi */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Course-Wise Syllabi</h2>
          {loadingSubjects || loadingCourse ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
          ) : courseSyllabi.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courseSyllabi.map((grp) => (
                <div
                  key={grp.subject.id}
                  className="p-5 rounded-xl border border-border bg-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-primary">
                        {grp.subject.code} · {grp.semesterLabel}
                      </span>
                      <h3 className="text-base font-semibold mt-0.5">{grp.subject.name}</h3>
                    </div>
                    <Link
                      to={`/subject/${grp.subject.id}?section=syllabus`}
                      className="text-xs font-semibold text-primary hover:underline shrink-0"
                    >
                      Open subject
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {grp.items.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => setWebPreview({ title: res.title, url: res.file_url })}
                        className="w-full flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 text-left text-xs font-semibold hover:border-primary/40 transition-colors"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <BookOpen className="h-4 w-4 text-primary shrink-0" />
                          <span className="truncate">{res.title}</span>
                        </span>
                        <span className="text-primary shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-xl border border-dashed border-border text-center text-sm text-muted-foreground">
              No course-level syllabus files uploaded for this filter yet.
            </div>
          )}
        </section>
      </main>

      <Dialog open={Boolean(webPreview)} onOpenChange={(o) => !o && setWebPreview(null)}>
        <DialogContent className="max-w-5xl w-[95vw] h-[88vh] p-0 gap-0 flex flex-col overflow-hidden">
          <DialogHeader className="px-5 py-3.5 border-b border-border flex flex-row items-center justify-between gap-3">
            <DialogTitle className="text-sm font-semibold truncate">
              {webPreview?.title}
            </DialogTitle>
            <div className="flex items-center gap-2 shrink-0">
              {webPreview?.url && isSafeHttpUrl(webPreview.url) && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(webPreview.url, "_blank", "noopener,noreferrer")}
                  className="h-8 text-xs gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>New Tab</span>
                </Button>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setWebPreview(null)}
                aria-label="Close preview"
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            {webPreview && (
              <Suspense
                fallback={
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    Loading syllabus viewer...
                  </div>
                }
              >
                <UniversalFileViewer url={webPreview.url} title={webPreview.title} />
              </Suspense>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
