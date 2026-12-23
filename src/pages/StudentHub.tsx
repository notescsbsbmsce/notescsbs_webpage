import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useToast } from "@/hooks/use-toast";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { fetchPublicSemesters, type Semester } from "@/lib/public-rest";
import {
  APP_PROFILE_EVENT,
  getStudentProfile,
  updateStudentProfile,
  type StudentProfile,
  type StudyFocusMode,
} from "@/lib/app-profile";
import {
  getNotificationPermissionState,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
  type NotificationPermissionState,
} from "@/lib/push-notifications";
import {
  Bell,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Layers,
  Mail,
  RefreshCw,
  Shield,
  Sparkles,
  Users,
  Zap,
} from "@/components/icons";

export default function StudentHub() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isNative = Capacitor.isNativePlatform();
  const [profile, setProfile] = useState<StudentProfile>(() => getStudentProfile());
  const [perm, setPerm] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [syncing, setSyncing] = useState(false);

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    const syncPerm = () => {
      void refreshNativePermissionState().then(setPerm);
    };
    const syncProfile = () => setProfile(getStudentProfile());
    syncPerm();
    window.addEventListener("notescsbs:notif-perm-changed", syncPerm);
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    return () => {
      window.removeEventListener("notescsbs:notif-perm-changed", syncPerm);
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
    };
  }, []);

  const handleEnableNotifications = async () => {
    const next = await requestAndRegisterNotifications();
    setPerm(next);
    window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
    if (next === "denied") {
      toast({
        title: "Notifications Blocked",
        description: isNative
          ? "Turn on notifications in Android Settings > Apps > NOTESCSBS > Notifications."
          : "Enable notifications from your browser site settings.",
      });
    }
  };

  const handleSyncLatest = async () => {
    setSyncing(true);
    try {
      clearPublicQueryCache(queryClient);
      await queryClient.invalidateQueries();
      toast({
        title: "Syncing Latest Content",
        description: "Refreshing live notes, notices, and seasonal UI updates...",
      });
      window.setTimeout(() => {
        window.location.reload();
      }, 400);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Student Hub · NOTESCSBS"
        description="Manage your active semester, study focus, notifications, live cloud sync, and theme appearance."
        canonicalPath="/hub"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-6 pb-24 max-w-3xl space-y-5">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
            Personalization &amp; Controls
          </span>
          <h1 className="text-3xl font-black tracking-tight mt-1">Student Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Tailor your semester workspace, study focus, alerts, and live cloud sync.
          </p>
        </div>

        {/* Personalized Profile & Study Preferences */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-base">Study Profile</h2>
              <p className="text-xs text-muted-foreground">
                Controls which semester and subject tabs appear first on your Home screen.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Display Name
            </label>
            <Input
              value={profile.name}
              onChange={(e) => updateStudentProfile({ name: e.target.value })}
              placeholder="e.g. Tushar"
              className="h-10 rounded-xl bg-muted/30 text-sm"
            />
          </div>

          {semesters.length > 0 && (
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Active Semester
              </label>
              <div className="flex flex-wrap gap-2">
                {semesters.map((sem) => {
                  const active = profile.activeSemesterId === sem.id;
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
                        toast({ title: `Switched Home to ${sem.name}` });
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/30 text-muted-foreground border-border hover:text-foreground"
                      }`}
                    >
                      {sem.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Default Subject Focus
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: "regular", label: "Notes", icon: BookOpen },
                  { key: "exam", label: "Exam PYQs", icon: Zap },
                  { key: "lab", label: "Labs", icon: FlaskConical },
                ] as { key: StudyFocusMode; label: string; icon: React.ElementType }[]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = profile.studyFocus === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      updateStudentProfile({ studyFocus: opt.key });
                      toast({ title: `Study focus set to ${opt.label}` });
                    }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1 transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-muted/20 text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[11px] font-bold">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Notifications Status Card */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-base">Academic &amp; Timetable Alerts</h2>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {perm === "granted"
                    ? "Active — receives live alerts plus background WorkManager checks even when closed."
                    : "Allow notifications to get alerted when new timetables, PYQs, or notes drop."}
                </p>
              </div>
            </div>
            {perm === "granted" && (
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-1" />
            )}
          </div>

          {perm !== "granted" && (
            <Button
              type="button"
              onClick={handleEnableNotifications}
              className="w-full h-11 rounded-2xl font-bold"
            >
              {perm === "denied" ? "Retry / Enable Notifications" : "Allow Notifications"}
            </Button>
          )}
        </section>

        {/* Live Cloud Sync & Theme */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm">Live Cloud Sync</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Auto-updates from NOTESCSBS cloud on launch (v1.0.3).
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={handleSyncLatest}
              disabled={syncing}
              className="w-full h-10 rounded-xl font-bold gap-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Check for Updates"}</span>
            </Button>
          </div>

          <div className="p-5 rounded-3xl bg-card border border-border shadow-sm flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-sm">Theme Appearance</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Switches app bars, dark logo &amp; snow mode.
              </p>
            </div>
            <ThemeToggle />
          </div>
        </section>

        {/* Quick Navigation Grid */}
        <section className="rounded-3xl bg-card border border-border divide-y divide-border/60 overflow-hidden shadow-sm">
          {[
            {
              label: "Explore All Semesters",
              desc: "Search & filter courses across Sem 1-8",
              to: "/courses",
              icon: Layers,
            },
            {
              label: "Saved Notes & Progress",
              desc: "Pinned subjects, study checkmarks & recents",
              to: "/saved",
              icon: BookMarked,
            },
            {
              label: "Digital Notice Board",
              desc: "Timetables, syllabi, and circulars",
              to: "/notices",
              icon: Bell,
            },
            {
              label: "Contributors & Team",
              desc: "Meet the students building NOTESCSBS",
              to: "/contributors",
              icon: Users,
            },
            {
              label: "Privacy Policy",
              desc: "How notifications & local storage work",
              to: "/privacy",
              icon: Shield,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-primary shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.desc}</p>
                  </div>
                </div>
                <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
              </Link>
            );
          })}

          <a
            href="mailto:notescsbsbmsce@gmail.com"
            className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-muted/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-primary shrink-0">
                <Mail className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm">Send Feedback</p>
                <p className="text-xs text-muted-foreground truncate">notescsbsbmsce@gmail.com</p>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
          </a>
        </section>
      </main>

      <Footer />
    </div>
  );
}
