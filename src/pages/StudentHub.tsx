import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { AboutNotesSection } from "@/components/hub/AboutNotesSection";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent, DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { getAppVersion, getUserInitials, isAppCompanionMode } from "@/lib/app-mode";
import {
  APP_PROFILE_EVENT,
  getStudentProfile,
  updateStudentProfile,
  type StudentProfile,
} from "@/lib/app-profile";
import {
  APP_DOWNLOADS_EVENT,
  clearAllOfflineDownloads,
  getTotalOfflineBytes,
} from "@/lib/app-downloads";
import { formatBytes } from "@/lib/app-planner";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { openNativeNotificationSettings, removePersistentItem } from "@/lib/native-prefs";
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
  getNotificationPermissionState,
  refreshNativePermissionState,
  requestAndRegisterNotifications,
  type NotificationPermissionState,
} from "@/lib/push-notifications";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  HelpCircle,
  Info,
  Mail,
  Moon,
  Pencil,
  RefreshCw,
  User,
  Users,
} from "@/components/icons";

type HubTab = "settings" | "about";

/**
 * Screen 15 - Account and Preferences (+ About & Legal tab).
 * Guest-first, zero forced login, clean flat row architecture.
 */
export default function StudentHub() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const appMode = isAppCompanionMode();
  const isNative = Capacitor.isNativePlatform();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: HubTab = searchParams.get("tab") === "about" ? "about" : "settings";

  const [profile, setProfile] = useState<StudentProfile>(() => getStudentProfile());
  const [offlineBytes, setOfflineBytes] = useState<number>(() => getTotalOfflineBytes());
  const [perm, setPerm] = useState<NotificationPermissionState>(() =>
    getNotificationPermissionState()
  );
  const [subscribed, setSubscribed] = useState<boolean>(() => isEmailAlreadySubscribed());
  const [savedEmail, setSavedEmail] = useState<string>(() => getSubscribedEmail());
  const [pendingSync, setPendingSync] = useState<boolean>(() => hasPendingEmailSync());
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => getLastSyncedAt());

  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [semDialogOpen, setSemDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);
  const [storageDialogOpen, setStorageDialogOpen] = useState(false);

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    const syncProfile = () => setProfile(getStudentProfile());
    const syncDl = () => setOfflineBytes(getTotalOfflineBytes());
    const syncPerm = () => {
      void refreshNativePermissionState().then(setPerm);
    };
    const syncEmail = () => {
      setSubscribed(isEmailAlreadySubscribed());
      setSavedEmail(getSubscribedEmail());
      setPendingSync(hasPendingEmailSync());
      setLastSyncedAt(getLastSyncedAt());
    };
    syncPerm();
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    window.addEventListener(APP_DOWNLOADS_EVENT, syncDl);
    window.addEventListener("notescsbs:notif-perm-changed", syncPerm);
    window.addEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    return () => {
      window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
      window.removeEventListener(APP_DOWNLOADS_EVENT, syncDl);
      window.removeEventListener("notescsbs:notif-perm-changed", syncPerm);
      window.removeEventListener(EMAIL_SUBSCRIBED_EVENT, syncEmail);
    };
  }, []);

  const setTab = (tab: HubTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "about") next.set("tab", "about");
    else next.delete("tab");
    setSearchParams(next, { replace: true });
  };

  const handleNotificationTap = async () => {
    if (perm === "granted") {
      toast({
        title: "Alerts are active",
        description: "New timetables, PYQs & resource alerts arrive automatically.",
      });
      return;
    }
    if (perm === "denied" && isNative && openNativeNotificationSettings()) {
      return;
    }
    const next = await requestAndRegisterNotifications();
    setPerm(next);
    window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = emailInput.trim();
    if (!clean) return;
    setSavingEmail(true);
    try {
      const status = await submitInstitutionalEmail(clean);
      if (status === "invalid") {
        toast({
          title: "Invalid email",
          description: "Enter a valid email address.",
          variant: "destructive",
        });
        return;
      }
      toast({
        title:
          status === "queued_offline"
            ? "Saved offline"
            : status === "duplicate"
              ? "Already registered"
              : "Email saved",
        description:
          status === "queued_offline"
            ? "Will sync automatically when back online."
            : "Added to the NOTESCSBS updates registry.",
      });
      setEmailInput("");
      setSubscribed(true);
      setSavedEmail(clean.toLowerCase());
      setPendingSync(status === "queued_offline");
      setEmailDialogOpen(false);
    } finally {
      setSavingEmail(false);
    }
  };

  const handleRefreshCache = async () => {
    clearPublicQueryCache(queryClient);
    recordLastSyncedAt();
    setLastSyncedAt(Date.now());
    await queryClient.invalidateQueries();
    toast({ title: "Cache refreshed", description: "Fetching latest catalog updates." });
    setStorageDialogOpen(false);
  };

  const displayName = profile.name.trim() || "Student Guest";
  const semSubtitle = profile.activeSemesterName || "No semester selected";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title={activeTab === "about" ? "About · NOTESCSBS" : "Account & Preferences · NOTESCSBS"}
        description="Manage your semester, appearance, notifications, offline storage, and About NOTESCSBS."
        canonicalPath="/hub"
      />

      {appMode ? (
        <header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex h-14 max-w-2xl md:max-w-4xl lg:max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{activeTab === "about" ? "About" : "Account"}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab(activeTab === "about" ? "settings" : "about")}
              className="inline-flex items-center rounded-full border border-border bg-secondary/75 px-3 min-h-[36px] text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
            >
              {activeTab === "about" ? "Preferences" : "About & legal"}
            </button>
          </div>
        </header>
      ) : (
        <Header />
      )}

      <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 space-y-6">
        {!appMode && (
          <div
            role="tablist"
            className="grid grid-cols-2 p-1 rounded-lg bg-muted/60 border border-border"
          >
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === "settings"}
              onClick={() => setTab("settings")}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                activeTab === "settings"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              Settings
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === "about"}
              onClick={() => setTab("about")}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                activeTab === "about"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              }`}
            >
              About &amp; Legal
            </button>
          </div>
        )}

        {activeTab === "settings" ? (
          <div className="space-y-6">
            {/* Avatar + Name Header */}
            <section className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground text-base font-bold border border-border">
                  {getUserInitials(profile.name)}
                </span>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold text-foreground truncate leading-tight">
                    {displayName}
                  </h1>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    BMSCE · CSBS · {semSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNameDraft(profile.name);
                  setNameDialogOpen(true);
                }}
                aria-label="Edit display name"
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 shrink-0 transition-colors"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            </section>

            {/* Guest-first Notice Card */}
            <section className="rounded-md bg-secondary/60 border border-border p-4 flex items-start gap-3">
              <User className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">Studying as a guest</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  No login required. Saved notes, reading progress, and planner tasks stay safely on this device.
                </p>
              </div>
            </section>

            {/* Preferences List */}
            <section className="space-y-2">
              <h2 className="text-[14px] font-bold text-foreground px-0.5">Preferences</h2>
              <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSemDialogOpen(true)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                >
                  <span
                    style={{
                      backgroundColor: "var(--tone-sage, #EAF2FE)",
                      color: "var(--tone-sage-ink, #1D4ED8)",
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded"
                  >
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">My semester</p>
                    <p className="text-[11px] text-muted-foreground">{semSubtitle}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>

                <div className="flex items-center gap-3 px-3.5 py-3 min-h-[58px]">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted text-foreground">
                    <Moon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Appearance</p>
                    <p className="text-[11px] text-muted-foreground">System, light, or dark</p>
                  </div>
                  <ThemeToggle />
                </div>

                <button
                  type="button"
                  onClick={() => void handleNotificationTap()}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                >
                  <span
                    style={{
                      backgroundColor: "var(--tone-sand, #F5F1EA)",
                      color: "var(--tone-sand-ink, #6B4E16)",
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded"
                  >
                    <Bell className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Resource alerts</p>
                    <p className="text-[11px] text-muted-foreground">
                      {perm === "granted"
                        ? "Enabled for timetables and new notes"
                        : perm === "denied"
                          ? "Blocked. Tap to open settings"
                          : "Off. Tap to opt in"}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setStorageDialogOpen(true)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                >
                  <span
                    style={{
                      backgroundColor: "var(--tone-slate, #EEF1F5)",
                      color: "var(--tone-slate-ink, #334155)",
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded"
                  >
                    <Download className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Offline storage</p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatBytes(offlineBytes)} used
                      {lastSyncedAt > 0
                        ? ` · Synced ${new Date(lastSyncedAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
                        : ""}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setEmailDialogOpen(true)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted text-foreground">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Email updates</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {subscribed
                        ? pendingSync
                          ? `Queued offline (${savedEmail})`
                          : savedEmail || "Registered on this device"
                        : "Optional academic updates sheet"}
                    </p>
                  </div>
                  {subscribed ? (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                </button>
              </div>
            </section>

            {/* Community & Support */}
            <section className="space-y-2">
              <h2 className="text-[14px] font-bold text-foreground px-0.5">
                Community &amp; support
              </h2>
              <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                <a
                  href={`mailto:notescsbsbmsce@gmail.com?subject=${encodeURIComponent(
                    `Contribute / App feedback (${semSubtitle})`
                  )}&body=${encodeURIComponent(
                    `Semester: ${semSubtitle}\n\nWhat would you like to share, fix, or help manage?\n`
                  )}`}
                  className="flex items-center gap-3 px-3.5 py-3 min-h-[58px] hover:bg-muted/50"
                >
                  <span
                    style={{
                      backgroundColor: "var(--tone-sand, #F5F1EA)",
                      color: "var(--tone-sand-ink, #6B4E16)",
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded"
                  >
                    <HelpCircle className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Report a problem</p>
                    <p className="text-[11px] text-muted-foreground">
                      Missing notes, bad links or feedback
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </a>

                <Link
                  to="/contributors"
                  className="flex items-center gap-3 px-3.5 py-3 min-h-[58px] hover:bg-muted/50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted text-foreground">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Contributors</p>
                    <p className="text-[11px] text-muted-foreground">
                      Meet the student team
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>

                <button
                  type="button"
                  onClick={() => setTab("about")}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-muted text-foreground">
                    <Info className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      About &amp; legal
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Privacy policy, data requests, copyright
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              </div>
            </section>

            <p className="text-center text-[11px] text-muted-foreground pt-1">
              NOTESCSBS · Independent student initiative · v{getAppVersion()}
            </p>
          </div>
        ) : (
          <AboutNotesSection />
        )}
      </main>

      {/* Edit Name Dialog */}
      <Dialog open={nameDialogOpen} onOpenChange={setNameDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Choose the name shown on your device.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Display name</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateStudentProfile({ name: nameDraft.trim() });
              setNameDialogOpen(false);
              toast({ title: "Name updated" });
            }}
            className="space-y-4 pt-2"
          >
            <Input
              autoFocus
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="e.g. Tushar Jain"
              className="h-10 rounded-md bg-card"
            />
            <Button type="submit" className="w-full h-10 rounded-md font-semibold">
              Save
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Semester Picker Dialog */}
      <Dialog open={semDialogOpen} onOpenChange={setSemDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Choose the semester you are studying.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Select semester</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2 pt-2">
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
                    setSemDialogOpen(false);
                    toast({ title: `Switched to ${sem.name}` });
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

      {/* Email Registry Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Enter your email address for resource updates.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Email updates</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEmail} className="space-y-4 pt-2">
            <p className="text-xs text-muted-foreground">
              {subscribed
                ? "Your email is saved on this device for updates. You can clear it below or email notescsbsbmsce@gmail.com to unsubscribe from our server."
                : "Optional: join the academic updates sheet once. You will not be asked again."}
            </p>
            <Input
              required
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder={savedEmail || "yourname@bmsce.ac.in"}
              className="h-10 rounded-md bg-card"
            />
            <Button
              type="submit"
              disabled={savingEmail}
              className="w-full h-10 rounded-md font-semibold"
            >
              {savingEmail ? "Saving..." : subscribed ? "Update email" : "Save email"}
            </Button>
            {subscribed && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  removePersistentItem("notescsbs_subscribed_email");
                  removePersistentItem("notescsbs_pending_email_sync");
                  removePersistentItem("hasSeenSubscription");
                  setSubscribed(false);
                  setSavedEmail("");
                  setPendingSync(false);
                  window.dispatchEvent(new CustomEvent(EMAIL_SUBSCRIBED_EVENT));
                  setEmailDialogOpen(false);
                  toast({
                    title: "Saved email cleared on device",
                    description: "To remove from server records, email notescsbsbmsce@gmail.com.",
                  });
                }}
                className="w-full h-10 rounded-md font-semibold text-destructive border-destructive/30 hover:bg-destructive/10"
              >
                Clear saved email from device
              </Button>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* Storage Management Dialog */}
      <Dialog open={storageDialogOpen} onOpenChange={setStorageDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5 space-y-4">
          <DialogDescription className="sr-only">Refresh the catalog or remove downloaded files from this device.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Offline storage &amp; cache</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            Offline downloads: <strong className="text-foreground">{formatBytes(offlineBytes)}</strong>.
            Catalog data refreshes automatically on launch.
          </p>
          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleRefreshCache()}
              className="w-full h-10 rounded-md font-semibold gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh catalog cache</span>
            </Button>
            {offlineBytes > 0 && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  void clearAllOfflineDownloads().then(() => {
                    toast({ title: "Offline files removed" });
                    setStorageDialogOpen(false);
                  });
                }}
                className="w-full h-10 rounded-md font-semibold"
              >
                Delete offline downloads
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                void clearAllOfflineDownloads().then(() => {
                  const keys: string[] = [];
                  for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (k && (k.startsWith("notescsbs_") || k === "hasSeenSubscription")) {
                      keys.push(k);
                    }
                  }
                  keys.forEach((k) => removePersistentItem(k));
                  clearPublicQueryCache(queryClient);
                  setStorageDialogOpen(false);
                  toast({ title: "All local app data cleared" });
                  window.location.href = "/";
                });
              }}
              className="w-full h-10 rounded-md text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              Reset all local app data
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
