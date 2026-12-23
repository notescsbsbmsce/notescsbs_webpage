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
  APP_LIBRARY_EVENT,
  getRecentSubjects,
  getSavedSubjects,
  getTotalSavedCount,
  toggleSavedSubject,
  type RecentSubject,
  type SavedSubject,
} from "@/lib/app-bookmarks";
import {
  APP_PROFILE_EVENT,
  getAllSubjectProgress,
  getExamCountdownDays,
  getLastOpenedFile,
  getStudentProfile,
  getStudyFocusLabel,
  type LastOpenedFile,
  type StudentProfile,
} from "@/lib/app-profile";
import { MobileOnboarding } from "@/components/mobile/MobileOnboarding";
import { SemesterCard } from "@/components/SemesterCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Bell,
  BookMarked,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Search,
  Settings,
  X,
} from "@/components/icons";

interface MobileAppHomeProps {
  semesters?: Semester[];
  isLoadingSemesters: boolean;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning";
  if (hr < 17) return "Good afternoon";
  return "Good evening";
}

function getSectionQueryParam(type: string): string {
  if (type === "lab") return "lab";
  if (type === "book") return "books";
  if (["cie1", "cie2", "cie3", "see"].includes(type)) return "pyq";
  return "notes";
}

export function MobileAppHome({ semesters, isLoadingSemesters }: MobileAppHomeProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [homeSubjectFilter, setHomeSubjectFilter] = useState<"all" | "theory" | "integrated" | "lab" | "saved">("all");
  const [profile, setProfile] = useState<StudentProfile>(() => getStudentProfile());
  const [lastFile, setLastFile] = useState<LastOpenedFile | null>(() => getLastOpenedFile());
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>(() =>
    getAllSubjectProgress()
  );
  const [recents, setRecents] = useState<RecentSubject[]>(() => getRecentSubjects());
  const [savedSubjects, setSavedSubjects] = useState<SavedSubject[]>(() => getSavedSubjects());
  const [savedCount, setSavedCount] = useState<number>(() => getTotalSavedCount());

  useEffect(() => {
    const syncLibrary = () => {
      setRecents(getRecentSubjects());
      setSavedSubjects(getSavedSubjects());
      setSavedCount(getTotalSavedCount());
    };
    const syncProfile = () => {
      setProfile(getStudentProfile());
      setLastFile(getLastOpenedFile());
      setProgressMap(getAllSubjectProgress());
    };
    window.addEventListener(APP_LIBRARY_EVENT, syncLibrary);
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener("storage", syncLibrary);
    window.addEventListener("storage", syncProfile);
    return () => {
      window.removeEventListener(APP_LIBRARY_EVENT, syncLibrary);
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener("storage", syncLibrary);
      window.removeEventListener("storage", syncProfile);
    };
  }, []);

  const { data: notices = [] } = useQuery<NoticeRecord[]>({
    queryKey: ["notices"],
    queryFn: fetchPublicNotices,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const latestNotice = notices[0] ?? null;

  // Directly fetch the student's active semester courses so they show right on Home (1-tap access)
  const activeSemObj = useMemo(
    () => semesters?.find((s) => s.id === profile.activeSemesterId) || null,
    [semesters, profile.activeSemesterId]
  );

  const { data: mySubjects = [], isLoading: isLoadingMySubjects } = useQuery<Subject[]>({
    queryKey: ["subjects", profile.activeSemesterId],
    queryFn: async () => {
      if (!profile.activeSemesterId) return [];
      return await fetchPublicSubjectsBySemester(
        profile.activeSemesterId,
        activeSemObj?.order ?? profile.activeSemesterOrder ?? 1
      );
    },
    enabled: Boolean(profile.onboardingDone && profile.activeSemesterId),
    staleTime: 10 * 60 * 1000,
  });

  // Load all subjects only when typing inside instant search
  const { data: allSubjects = [], isFetching: isSearchingSubjects } = useQuery<Subject[]>({
    queryKey: ["mobile-all-subjects", semesters?.map((s) => s.id).join(",")],
    queryFn: async () => {
      if (!semesters || semesters.length === 0) return [];
      const res = await Promise.allSettled(
        semesters.map((sem) => fetchPublicSubjectsBySemester(sem.id, sem.order))
      );
      const merged: Subject[] = [];
      for (const item of res) {
        if (item.status === "fulfilled" && Array.isArray(item.value)) {
          merged.push(...item.value);
        }
      }
      return Array.from(new Map(merged.map((s) => [s.id, s])).values());
    },
    enabled: Boolean(semesters && semesters.length > 0 && searchQuery.trim().length > 0),
    staleTime: 10 * 60 * 1000,
  });

  const cleanSearch = searchQuery.trim().toLowerCase();

  const matchingSubjects = useMemo(() => {
    if (!cleanSearch) return [];
    return allSubjects
      .filter(
        (s) =>
          s.name.toLowerCase().includes(cleanSearch) ||
          s.code.toLowerCase().includes(cleanSearch)
      )
      .slice(0, 8);
  }, [allSubjects, cleanSearch]);

  const matchingNotices = useMemo(() => {
    if (!cleanSearch) return [];
    return notices
      .filter(
        (n) =>
          n.title.toLowerCase().includes(cleanSearch) ||
          n.type.toLowerCase().includes(cleanSearch) ||
          (n.description || "").toLowerCase().includes(cleanSearch)
      )
      .slice(0, 4);
  }, [notices, cleanSearch]);

  const savedIdSet = useMemo(
    () => new Set(savedSubjects.map((s) => s.id)),
    [savedSubjects]
  );

  const filteredMySubjects = useMemo(() => {
    return mySubjects.filter((sub) => {
      if (homeSubjectFilter === "saved") return savedIdSet.has(sub.id);
      if (homeSubjectFilter === "all") return true;
      return normalizeSubjectMode(sub) === homeSubjectFilter;
    });
  }, [mySubjects, homeSubjectFilter, savedIdSet]);

  // First-launch onboarding for Android app personalization
  if (!profile.onboardingDone) {
    return (
      <MobileOnboarding
        semesters={semesters}
        onComplete={() => setProfile(getStudentProfile())}
      />
    );
  }

  const countdownDays = getExamCountdownDays(profile.examCountdown);
  const greetingHeading = profile.name
    ? `Hi, ${profile.name}!`
    : `${getGreeting()}!`;

  return (
    <div className="container mx-auto px-4 pt-4 pb-24 space-y-5">
      {/* Personalized Greeting + Settings Button */}
      <section className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-primary truncate">
            {profile.activeSemesterName
              ? `${profile.activeSemesterName} · ${getStudyFocusLabel(profile.studyFocus)}`
              : getStudyFocusLabel(profile.studyFocus)}
          </p>
          <h1 className="text-2xl font-black tracking-tight text-foreground truncate mt-0.5">
            {greetingHeading}
          </h1>
        </div>
        <Link
          to="/hub"
          aria-label="Open Settings and About Us"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-card border border-border text-xs font-bold text-foreground shadow-sm active:scale-95 transition-transform shrink-0"
        >
          <Settings className="h-3.5 w-3.5 text-primary" />
          <span>Settings</span>
        </Link>
      </section>

      {/* Optional Personal Exam Countdown Banner */}
      {profile.examCountdown && countdownDays !== null && countdownDays >= 0 && (
        <section>
          <Link
            to="/hub"
            className="w-full p-3.5 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-card to-card flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                <Calendar className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                  Upcoming Goal
                </p>
                <p className="text-sm font-bold text-foreground truncate">
                  {profile.examCountdown.label}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-black shrink-0">
              {countdownDays === 0 ? "Today" : `${countdownDays}d left`}
            </span>
          </Link>
        </section>
      )}

      {/* Instant App-Wide Search */}
      <section className="relative">
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Jump to any subject (DSA, DBMS), PYQ, or notice..."
            className="h-12 pl-10 pr-10 rounded-2xl bg-card border-border/80 text-sm shadow-sm"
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

        {cleanSearch && (
          <div className="mt-2 rounded-2xl border border-border bg-card shadow-xl overflow-hidden divide-y divide-border/60">
            {isSearchingSubjects && matchingSubjects.length === 0 ? (
              <div className="p-4 text-xs text-muted-foreground">Searching courses...</div>
            ) : matchingSubjects.length === 0 && matchingNotices.length === 0 ? (
              <div className="p-4 text-xs text-muted-foreground">
                No courses or notices matched &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <>
                {matchingSubjects.map((sub) => (
                  <button
                    key={`sub-${sub.id}`}
                    type="button"
                    onClick={() => navigate(`/subject/${sub.id}`)}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/40 active:bg-muted/60"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                        {sub.code}
                      </span>
                      <p className="text-sm font-bold text-foreground truncate">{sub.name}</p>
                    </div>
                    <Badge variant="outline" className="text-[9px] uppercase shrink-0">
                      {normalizeSubjectMode(sub)}
                    </Badge>
                  </button>
                ))}
                {matchingNotices.map((notice) => (
                  <button
                    key={`not-${notice.id}`}
                    type="button"
                    onClick={() => navigate(`/notices?notice=${notice.id}`)}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">
                        {notice.type}
                      </span>
                      <p className="text-sm font-bold text-foreground truncate">{notice.title}</p>
                    </div>
                    <Bell className="h-4 w-4 text-amber-500 shrink-0" />
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </section>

      {/* Resume Last Opened File Card */}
      {lastFile && (
        <section>
          <button
            type="button"
            onClick={() =>
              navigate(
                `/subject/${lastFile.subjectId}?section=${getSectionQueryParam(
                  lastFile.type
                )}&resource=${encodeURIComponent(lastFile.id)}`
              )
            }
            className="w-full text-left p-4 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 via-card to-card shadow-sm flex items-center justify-between gap-3 active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">
                  Resume Reading · {lastFile.subjectCode}
                </span>
                <p className="text-sm font-bold text-foreground truncate mt-0.5">
                  {lastFile.title}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-indigo-500 shrink-0" />
          </button>
        </section>
      )}

      {/* Latest Notice / Timetable Highlight */}
      {latestNotice && (
        <section>
          <button
            type="button"
            onClick={() => navigate(`/notices?notice=${latestNotice.id}`)}
            className="w-full text-left p-4 rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card shadow-sm flex items-start justify-between gap-3 active:scale-[0.99] transition-transform"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[9px] font-black uppercase tracking-widest">
                    Latest · {latestNotice.type}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(latestNotice.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground mt-1 line-clamp-1">
                  {latestNotice.title}
                </p>
                {latestNotice.description && (
                  <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                    {latestNotice.description}
                  </p>
                )}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-primary shrink-0 mt-3" />
          </button>
        </section>
      )}

      {/* Direct My Semester Subjects (Zero Extra Tap!) */}
      {profile.activeSemesterId ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                {profile.activeSemesterName || "My Semester"} Subjects
              </h2>
            </div>
            <Link to="/courses" className="text-xs font-bold text-primary">
              All Semesters
            </Link>
          </div>

          {isLoadingMySubjects ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-24 rounded-2xl" />
              ))}
            </div>
          ) : mySubjects.length > 0 ? (
            <>
              <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "theory", label: "Theory" },
                    { key: "integrated", label: "Integrated" },
                    { key: "lab", label: "Labs" },
                    { key: "saved", label: "Saved" },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setHomeSubjectFilter(chip.key)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold shrink-0 border transition-colors ${
                      homeSubjectFilter === chip.key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              {filteredMySubjects.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredMySubjects.map((sub) => {
                const mode = normalizeSubjectMode(sub);
                const doneCount = (progressMap[String(sub.id)] || []).length;
                const saved = savedIdSet.has(sub.id);
                return (
                  <Link
                    key={sub.id}
                    to={`/subject/${sub.id}`}
                    className="p-4 rounded-2xl bg-card border border-border hover:border-primary/40 transition-all flex flex-col justify-between gap-3 shadow-sm active:scale-[0.99]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                          {sub.code}
                        </span>
                        <h3 className="font-bold text-sm leading-snug line-clamp-2 mt-0.5">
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
                            : "text-muted-foreground/60 hover:text-primary"
                        }`}
                      >
                        <BookMarked className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                      <span className="uppercase font-bold tracking-wider">{mode}</span>
                      {doneCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-500 font-bold">
                          <CheckCircle2 className="h-3 w-3" />
                          {doneCount} studied
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
                </div>
              ) : (
                <div className="p-5 text-center rounded-2xl border border-dashed border-border text-xs text-muted-foreground">
                  No subjects match this filter.{" "}
                  <button
                    type="button"
                    onClick={() => setHomeSubjectFilter("all")}
                    className="text-primary font-bold underline"
                  >
                    Show all
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="p-6 text-center rounded-2xl border border-dashed border-border">
              <p className="text-xs text-muted-foreground">
                No subjects loaded yet for this semester.{" "}
                <Link to="/courses" className="text-primary font-bold underline">
                  Browse all courses
                </Link>
              </p>
            </div>
          )}
        </section>
      ) : (
        <section id="semesters" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                Choose a Semester
              </h2>
            </div>
            <Link to="/hub" className="text-xs font-bold text-primary">
              Set Default
            </Link>
          </div>
          {isLoadingSemesters ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-3xl" />
              ))}
            </div>
          ) : semesters && semesters.length > 0 ? (
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
              {semesters.map((semester, index) => (
                <SemesterCard
                  key={semester.id}
                  id={semester.id}
                  name={semester.name}
                  order={semester.order}
                  index={index}
                />
              ))}
            </div>
          ) : null}
        </section>
      )}

      {/* Quick Study Workflows */}
      <section className="grid grid-cols-2 gap-3">
        <Link
          to="/saved"
          className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <BookMarked className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-foreground">Saved Shelf</p>
            <p className="text-[11px] text-muted-foreground truncate">
              {savedCount === 0 ? "Pin notes & units" : `${savedCount} saved`}
            </p>
          </div>
        </Link>

        <Link
          to="/courses"
          className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-sm active:scale-[0.98] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-foreground">All Semesters</p>
            <p className="text-[11px] text-muted-foreground truncate">Explore Sem 1-8</p>
          </div>
        </Link>
      </section>

      {/* Continue Studying Strip */}
      {recents.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-black uppercase tracking-wider text-foreground">
                Continue Studying
              </h2>
            </div>
            <Link to="/saved" className="text-xs font-bold text-primary">
              History
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
            {recents.map((item) => (
              <Link
                key={`recent-${item.id}`}
                to={`/subject/${item.id}`}
                className="min-w-[165px] max-w-[180px] p-4 rounded-2xl bg-card border border-border shrink-0 flex flex-col justify-between gap-3 shadow-sm active:scale-[0.98] transition-transform"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                    {item.code}
                  </span>
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <p className="text-sm font-bold text-foreground line-clamp-2 leading-snug">
                  {item.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
