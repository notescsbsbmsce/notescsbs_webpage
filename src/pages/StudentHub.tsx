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
import { openNativeNotificationSettings } from "@/lib/native-prefs";
import {
  EMAIL_SUBSCRIBED_EVENT,
  fetchPublicSemesters,
  getLastSyncedAt,
  getSubscribedEmail,
  hasPendingEmailSync,
  isEmailAlreadySubscribed,
  recordLastSyncedAt,
  submitInstitutionalEmail,
  type Semester,
} from "@/lib/public-rest";
import {
  ACCENT_OPTIONS,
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
  Calendar,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  GraduationCap,
  Info,
  Layers,
  Mail,
  RefreshCw,
  Settings,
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
  const [subscribed, setSubscribed] = useState<boolean>(() => isEmailAlreadySubscribed());
  const [savedEmail, setSavedEmail] = useState<string>(() => getSubscribedEmail());
  const [pendingSync, setPendingSync] = useState<boolean>(() => hasPendingEmailSync());
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => getLastSyncedAt());
  const [emailInput, setEmailInput] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [examLabel, setExamLabel] = useState(profile.examCountdown?.label || "");
  const [examDate, setExamDate] = useState(profile.examCountdown?.date || "");
  const [syncing, setSyncing] = useState(false);

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    const syncPerm = () => {
      void refreshNativePermissionState().then(setPerm);
    };
    const syncProfile = () => {
      const next = getStudentProfile();
      setProfile(next);
    };
    const syncEmail = () => {
      setSubscribed(isEmailAlreadySubscribed());
      setSavedEmail(getSubscribedEmail());
      setPendingSync(hasPendingEmailSync());
      setLastSyncedAt(getLastSyncedAt());
    };
    syncPerm();
    window.addEventListener("notescsbs:notif-perm-changed", syncPerm);
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    return () => {
      window.removeEventListener("notescsbs:notif-perm-changed", syncPerm);
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    };
  }, []);

  const handleEnableNotifications = async () => {
    if (perm === "denied" && isNative && openNativeNotificationSettings()) {
      toast({
        title: "Opening App Notification Settings",
        description: "Turn ON notifications for NOTESCSBS in Android settings.",
      });
      return;
    }

    const next = await requestAndRegisterNotifications();
    setPerm(next);
    window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
    if (next === "denied") {
      if (isNative) {
        openNativeNotificationSettings();
      }
      toast({
        title: "Notifications Blocked",
        description: isNative
          ? "Turn on notifications in Android Settings > Apps > NOTESCSBS > Notifications."
          : "Enable notifications from your browser site settings.",
      });
    }
  };

  const handleEmailSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = emailInput.trim();
    if (!clean) return;
    setSavingEmail(true);
    try {
      const status = await submitInstitutionalEmail(clean);
      if (status === "invalid") {
        toast({
          title: "Invalid Email",
          description: "Please enter a valid email address (e.g. name@bmsce.ac.in).",
          variant: "destructive",
        });
        return;
      }
      toast({
        title:
          status === "duplicate"
            ? "Already Registered"
            : status === "queued_offline"
              ? "Saved Offline"
              : "Email Saved",
        description:
          status === "queued_offline"
            ? "Queued safely on your device and will sync automatically when online."
            : "Synced with the NOTESCSBS academic updates sheet & registry.",
      });
      setEmailInput("");
      setSubscribed(true);
      setSavedEmail(clean.toLowerCase());
      setPendingSync(status === "queued_offline");
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSaveCountdown = () => {
    if (!examLabel.trim() || !examDate) {
      updateStudentProfile({ examCountdown: null });
      toast({ title: "Exam countdown cleared" });
      return;
    }
    updateStudentProfile({
      examCountdown: { label: examLabel.trim(), date: examDate },
    });
    toast({ title: "Exam countdown saved", description: `${examLabel.trim()} pinned to Home.` });
  };

  const handleSyncLatest = async () => {
    setSyncing(true);
    try {
      clearPublicQueryCache(queryClient);
      recordLastSyncedAt();
      setLastSyncedAt(Date.now());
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
        title="Settings & About Us · NOTESCSBS"
        description="Manage your local profile, active semester, email updates, notification permissions, accent theme, and About NOTESCSBS."
        canonicalPath="/hub"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-6 pb-24 max-w-3xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
              Settings &amp; Personalization
            </span>
            <h1 className="text-3xl font-black tracking-tight leading-none mt-0.5">
              Student Hub
            </h1>
          </div>
        </div>

        {/* Personalized Profile & Study Preferences */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-base">Local Study Profile</h2>
              <p className="text-xs text-muted-foreground">
                Saved directly on your device — no password or login account required.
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

        {/* Exam Countdown Widget Setup */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-base">Personal Exam Countdown</h2>
              <p className="text-xs text-muted-foreground">
                Pin an upcoming CIE, lab exam, or SEE date on your Home screen.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              value={examLabel}
              onChange={(e) => setExamLabel(e.target.value)}
              placeholder="e.g. CIE-3 Exams"
              className="h-10 rounded-xl bg-muted/30 text-sm"
            />
            <Input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="h-10 rounded-xl bg-muted/30 text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={handleSaveCountdown}
              className="rounded-xl px-5 font-bold"
            >
              Save Countdown
            </Button>
            {profile.examCountdown && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setExamLabel("");
                  setExamDate("");
                  updateStudentProfile({ examCountdown: null });
                }}
                className="rounded-xl text-xs text-muted-foreground"
              >
                Clear
              </Button>
            )}
          </div>
        </section>

        {/* Email Updates Registry (Update-Proof Persistence) */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Mail className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-base">Academic Updates Email</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {subscribed
                  ? pendingSync
                    ? `Saved offline (${savedEmail || "queued"}) — will sync automatically when online.`
                    : savedEmail
                      ? `Registered: ${savedEmail} — synced to your updates sheet & never asked again.`
                      : "Already registered on this device — you will not be asked again across updates."
                  : "Optional: Join the same institutional sheet used in the admin panel."}
              </p>
            </div>
            {subscribed && <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />}
          </div>

          {!subscribed && (
            <form onSubmit={handleEmailSave} className="flex gap-2">
              <Input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="yourname@bmsce.ac.in"
                className="h-10 rounded-xl bg-muted/30 text-sm"
              />
              <Button
                type="submit"
                size="sm"
                disabled={savingEmail}
                className="h-10 px-4 rounded-xl font-bold shrink-0"
              >
                {savingEmail ? "..." : "Save"}
              </Button>
            </form>
          )}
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
              {perm === "denied" && isNative
                ? "Open Android Notification Settings"
                : perm === "denied"
                  ? "Retry / Enable Notifications"
                  : "Allow Notifications"}
            </Button>
          )}
        </section>

        {/* Appearance, Accent Color & Winter Snow */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-sm">Theme Appearance</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Switches app bars, dark logo &amp; contrast mode.
              </p>
            </div>
            <ThemeToggle />
          </div>

          <div className="space-y-2 border-t border-border/60 pt-4">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Accent Color
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = profile.accentColor === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateStudentProfile({ accentColor: opt.key })}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                      active ? "border-foreground bg-muted/50" : "border-border bg-background/40"
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shadow-sm"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span className="text-[10px] font-bold">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-4">
            <div>
              <h2 className="font-bold text-sm">Winter Snowfall Effect</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Toggle ambient crystal snowflakes on or off anytime.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant={profile.snowEnabled ? "default" : "outline"}
              onClick={() => updateStudentProfile({ snowEnabled: !profile.snowEnabled })}
              className="rounded-xl px-4 font-bold shrink-0"
            >
              {profile.snowEnabled ? "ON" : "OFF"}
            </Button>
          </div>
        </section>

        {/* Live Cloud Sync */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm">Live Cloud Sync</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Auto-updates from NOTESCSBS cloud on launch (v1.0.4)
                {lastSyncedAt > 0
                  ? ` · Last synced ${new Date(lastSyncedAt).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncLatest}
            disabled={syncing}
            className="h-10 rounded-xl font-bold gap-2 text-xs shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Syncing..." : "Check for Updates"}</span>
          </Button>
        </section>

        {/* Google Play Compliant About Us Section */}
        <section className="p-5 rounded-3xl bg-card border border-border shadow-sm space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-base">About NOTESCSBS</h2>
              <p className="text-[11px] font-semibold text-muted-foreground">Version 1.0.4 · BMSCE CSBS Student Hub</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            NOTESCSBS is an independent, student-built academic repository organizing lecture notes, lab manuals, PYQs, textbooks, and department notices for Computer Science &amp; Business Systems (CSBS) students at BMS College of Engineering, Bengaluru. No user account or password is required to access study resources.
          </p>
          <p className="text-[11px] text-muted-foreground/80">
            Created by <span className="font-bold text-foreground">Tushar Jain</span> with student contributors.
          </p>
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
              desc: "Data safety, notifications & local storage",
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
                <p className="font-bold text-sm">Contact &amp; Feedback</p>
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
