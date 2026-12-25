import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  fetchPublicNotices,
  fetchPublicSubjectsBySemester,
  normalizeSubjectMode,
  type NoticeRecord,
  type Semester,
  type Subject,
} from "@/lib/public-rest";
import {
  APP_PROFILE_EVENT,
  getLastOpenedFile,
  getStudentProfile,
  updateStudentProfile,
  type LastOpenedFile,
  type StudentProfile,
} from "@/lib/app-profile";
import {
  APP_PLANNER_EVENT,
  getNextUpcomingTask,
  type PlannerTask,
} from "@/lib/app-planner";
import { SubjectEmblem } from "@/components/subject/SubjectEmblem";
import { MobileOnboarding } from "@/components/mobile/MobileOnboarding";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent, DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  QuickDownloadsIcon,
  QuickNoticeBoardIcon,
  QuickPyqIcon,
  QuickSyllabusIcon,
} from "@/components/icons";

interface MobileAppHomeProps {
  semesters?: Semester[];
  isLoadingSemesters: boolean;
}

function getSectionQueryParam(type: string): string {
  if (type === "lab") return "lab";
  if (type === "book") return "books";
  if (["cie1", "cie2", "cie3", "see"].includes(type)) return "pyq";
  return "notes";
}

function formatShortDateHeading(): string {
  return new Date()
    .toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long" })
    .toUpperCase();
}

function formatRelativeOpened(ts: number): string {
  const diffDays = Math.floor((Date.now() - ts) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Opened today";
  if (diffDays === 1) return "Last opened yesterday";
  return `Opened ${diffDays} days ago`;
}

function formatTaskBadge(iso: string): { day: string; month: string } {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: "--", month: "" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
  };
}

/**
 * Screen 03 - Personal Study Desk.
 * Zero marketing hero, zero fake records, low visual noise, 1-2 tap resume flow.
 */
export function MobileAppHome({ semesters = [], isLoadingSemesters }: MobileAppHomeProps) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<StudentProfile>(() => getStudentProfile());
  const [lastFile, setLastFile] = useState<LastOpenedFile | null>(() => getLastOpenedFile());
  const [nextTask, setNextTask] = useState<PlannerTask | null>(() => getNextUpcomingTask());
  const [semPickerOpen, setSemPickerOpen] = useState(false);

  useEffect(() => {
    const syncProfile = () => {
      setProfile(getStudentProfile());
      setLastFile(getLastOpenedFile());
    };
    const syncPlanner = () => setNextTask(getNextUpcomingTask());
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener(APP_PLANNER_EVENT, syncPlanner);
    window.addEventListener("storage", syncProfile);
    window.addEventListener("storage", syncPlanner);
    return () => {
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener(APP_PLANNER_EVENT, syncPlanner);
      window.removeEventListener("storage", syncProfile);
      window.removeEventListener("storage", syncPlanner);
    };
  }, []);

  const activeSem = useMemo(() => {
    if (profile.activeSemesterId) {
      return semesters.find((s) => s.id === profile.activeSemesterId) || null;
    }
    return semesters.find((s) => s.order === 5) || semesters[0] || null;
  }, [semesters, profile.activeSemesterId]);

  const { data: mySubjects = [], isLoading: isLoadingSubjects } = useQuery<Subject[]>({
    queryKey: ["subjects", activeSem?.id],
    queryFn: async () => {
      if (!activeSem) return [];
      return fetchPublicSubjectsBySemester(activeSem.id, activeSem.order);
    },
    enabled: Boolean(profile.onboardingDone && activeSem),
    staleTime: 10 * 60 * 1000,
  });

  const { data: notices = [] } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 15 * 1000,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    enabled: profile.onboardingDone,
  });

  if (!profile.onboardingDone) {
    return (
      <MobileOnboarding
        semesters={semesters}
        onComplete={() => setProfile(getStudentProfile())}
      />
    );
  }

  const semShortLabel = activeSem
    ? `Sem ${activeSem.order}`
    : profile.activeSemesterOrder
      ? `Sem ${profile.activeSemesterOrder}`
      : "Semester";

  const visibleSubjects = mySubjects.slice(0, 4);

  return (
    <div className="mx-auto max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 space-y-6">
      {/* Date + Study Desk Title + Semester Switcher Pill */}
      <section className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {formatShortDateHeading()}
          </p>
          <h1 className="text-[28px] font-bold leading-[1.12] tracking-tight text-foreground">
            Your study desk
          </h1>
          <p className="text-[13px] text-muted-foreground">
            {lastFile
              ? "Pick up where you left off."
              : profile.name
                ? `Ready to study, ${profile.name.split(/\s+/)[0]}.`
                : "Open a subject below to begin studying."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSemPickerOpen(true)}
          className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground border border-border/70 shrink-0 min-h-[44px] mt-3"
        >
          <span>{semShortLabel}</span>
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Primary Forest Card - Real Resume Reading or Honest First-Time State */}
      <section>
        {lastFile ? (
          <button
            type="button"
            onClick={() =>
              navigate(
                `/subject/${lastFile.subjectId}?section=${getSectionQueryParam(
                  lastFile.type
                )}&resource=${encodeURIComponent(lastFile.id)}`
              )
            }
            className="w-full rounded-lg bg-primary text-primary-foreground p-5 text-left space-y-4 active:opacity-95 transition-opacity"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-80">
                  Continue Reading
                </p>
                <h2 className="text-xl font-bold leading-snug truncate">
                  {lastFile.subjectName}
                </h2>
                <p className="text-xs opacity-85 truncate">
                  {lastFile.unit ? `${lastFile.unit} · ` : ""}
                  {lastFile.title}
                </p>
              </div>
              <BookOpen className="h-5 w-5 opacity-80 shrink-0 mt-0.5" />
            </div>


            <div className="flex items-center justify-between text-xs">
              <span className="opacity-85">{formatRelativeOpened(lastFile.openedAt)}</span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white text-blue-800 px-4 min-h-11 text-sm font-semibold">
                Resume
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate("/courses")}
            className="w-full rounded-lg bg-primary text-primary-foreground p-5 text-left space-y-3 active:opacity-95 transition-opacity"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-80">
                  Get Started
                </p>
                <h2 className="text-xl font-bold leading-snug">
                  Find your first notes
                </h2>
                <p className="text-xs opacity-85 leading-relaxed">
                  Browse lecture notes, PYQs, and lab guides for {semShortLabel}.
                </p>
              </div>
              <BookOpen className="h-5 w-5 opacity-80 shrink-0 mt-0.5" />
            </div>
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white text-blue-800 px-4 min-h-11 text-sm font-semibold">
                <span>Open subjects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </button>
        )}
      </section>

      {/* Your Subjects Compact Rows */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-foreground">Your subjects</h2>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span>View all</span>
            <ArrowRight className="h-3 w-3 text-primary" />
          </Link>
        </div>

        {isLoadingSemesters || isLoadingSubjects ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[60px] rounded-md" />
            ))}
          </div>
        ) : visibleSubjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-3 rounded-md border border-border bg-card divide-y divide-border md:border-0 md:bg-transparent md:divide-y-0 overflow-hidden md:overflow-visible">
            {visibleSubjects.map((sub) => {
              const mode = normalizeSubjectMode(sub);
              const modeLabel =
                mode === "integrated"
                  ? "Theory + lab"
                  : mode === "lab"
                    ? "Lab"
                    : "Theory";
              return (
                <Link
                  key={sub.id}
                  to={`/subject/${sub.id}`}
                  className="flex items-center gap-3.5 px-3.5 py-3 min-h-[64px] md:rounded-md md:border md:border-border md:bg-card hover:bg-muted/50 active:bg-muted transition-colors"
                >
                  <SubjectEmblem name={sub.name} code={sub.code} mode={mode} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold text-foreground line-clamp-2 leading-snug">
                      {sub.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {sub.code} · {modeLabel}
                    </p>
                  </div>
                  <span className="study-go"><ChevronRight className="h-4 w-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-border bg-card p-5 text-center space-y-2.5 text-xs text-muted-foreground">
            <p>No subjects loaded for this semester yet.</p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3.5 min-h-[38px] text-xs font-semibold text-primary"
            >
              <span>Browse all semesters</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* Upcoming Personal Planner Item */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-foreground">Upcoming</h2>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span>Open planner</span>
            <ArrowRight className="h-3 w-3 text-primary" />
          </Link>
        </div>

        {nextTask ? (
          <Link
            to="/planner"
            className="flex items-center gap-3.5 rounded-md border border-border bg-card px-3.5 py-3 min-h-[60px] hover:bg-muted/50 transition-colors"
          >
            {(() => {
              const badge = formatTaskBadge(nextTask.dueDate);
              return (
                <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded bg-secondary/70 leading-none">
                  <span className="text-sm font-bold text-foreground tabular-nums">
                    {badge.day}
                  </span>
                  <span className="text-[9px] font-bold text-muted-foreground mt-0.5">
                    {badge.month}
                  </span>
                </div>
              );
            })()}
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-foreground truncate">
                {nextTask.title}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                Personal study reminder{nextTask.reminderTime ? ` · ${nextTask.reminderTime}` : ""}
              </p>
            </div>
            <span className="study-go"><ChevronRight className="h-4 w-4" /></span>
          </Link>
        ) : (
          <Link
            to="/planner"
            className="flex items-center justify-between gap-3 rounded-md border border-dashed border-border bg-card px-4 py-3.5 min-h-[56px] text-xs font-medium text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors"
          >
            <span>Add a personal study task or exam reminder</span>
            <Plus className="h-4 w-4 text-primary shrink-0" />
          </Link>
        )}
      </section>

      {/* Quick Access 2x2 Grid */}
      <section className="space-y-2.5">
        <h2 className="text-[15px] font-bold text-foreground">Quick access</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3.5">
          <Link
            to="/syllabus"
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-3 min-h-[64px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-indigo-500/12 text-indigo-600 border-indigo-500/25 dark:bg-indigo-400/14 dark:text-indigo-300 dark:border-indigo-400/25">
              <QuickSyllabusIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">Syllabus</p>
              <p className="text-[11px] font-normal text-muted-foreground">Scheme &amp; units</p>
            </div>
          </Link>
          <Link
            to="/search?type=pyq"
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-3 min-h-[64px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-amber-500/12 text-amber-600 border-amber-500/25 dark:bg-amber-400/14 dark:text-amber-300 dark:border-amber-400/25">
              <QuickPyqIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">PYQs</p>
              <p className="text-[11px] font-normal text-muted-foreground">Past papers</p>
            </div>
          </Link>
          <Link
            to="/saved?tab=downloads"
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-3 min-h-[64px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/14 dark:text-emerald-300 dark:border-emerald-400/25">
              <QuickDownloadsIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">Downloads</p>
              <p className="text-[11px] font-normal text-muted-foreground">Offline files</p>
            </div>
          </Link>
          <Link
            to="/notices"
            className="flex items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-3 min-h-[64px] text-xs font-semibold text-foreground hover:border-primary/40 active:scale-[0.98] transition-all"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/12 text-primary">
              <QuickNoticeBoardIcon className="h-5 w-5" />
              {notices.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                  {notices.length > 9 ? "9+" : notices.length}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">Notices</p>
              <p className="text-[11px] font-normal text-muted-foreground">Circulars &amp; dates</p>
            </div>
          </Link>
        </div>
      </section>

      {/* Semester Switcher Dialog */}
      <Dialog open={semPickerOpen} onOpenChange={setSemPickerOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Choose the semester to show on your home screen.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Select your semester</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-2">
            {semesters.map((sem) => {
              const active = activeSem?.id === sem.id;
              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => {
                    updateStudentProfile({
                      activeSemesterId: sem.id,
                      activeSemesterOrder: sem.order,
                      activeSemesterName: sem.name,
                      onboardingDone: true,
                    });
                    setSemPickerOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-md border px-3.5 py-3 text-xs font-semibold min-h-[44px] transition-colors ${
                    active
                      ? "border-primary bg-secondary text-foreground"
                      : "border-border bg-card text-foreground hover:border-primary/40"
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
    </div>
  );
}
