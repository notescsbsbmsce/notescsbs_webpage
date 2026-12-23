import { useState } from "react";
import {
  isEmailAlreadySubscribed,
  submitInstitutionalEmail,
  type Semester,
} from "@/lib/public-rest";
import {
  getStudentProfile,
  updateStudentProfile,
  type StudyFocusMode,
} from "@/lib/app-profile";
import { requestAndRegisterNotifications } from "@/lib/push-notifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Mail,
  Zap,
} from "@/components/icons";

interface MobileOnboardingProps {
  semesters?: Semester[];
  onComplete: () => void;
}

export function MobileOnboarding({ semesters = [], onComplete }: MobileOnboardingProps) {
  const { toast } = useToast();
  const initial = getStudentProfile();
  const alreadySubscribed = isEmailAlreadySubscribed();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState("");
  const [selectedSemId, setSelectedSemId] = useState<number | null>(
    initial.activeSemesterId ?? (semesters[4]?.id || semesters[0]?.id || null)
  );
  const [studyFocus, setStudyFocus] = useState<StudyFocusMode>(initial.studyFocus);
  const [topics, setTopics] = useState(initial.alertTopics);
  const [submitting, setSubmitting] = useState(false);

  const selectedSem = semesters.find((s) => s.id === selectedSemId) || semesters[0];

  const persistProfileAndEmail = async () => {
    updateStudentProfile({
      name: name.trim(),
      activeSemesterId: selectedSem ? selectedSem.id : selectedSemId,
      activeSemesterOrder: selectedSem ? selectedSem.order : null,
      activeSemesterName: selectedSem ? selectedSem.name : "",
      studyFocus,
      alertTopics: topics,
      onboardingDone: true,
    });

    const cleanEmail = email.trim();
    if (!alreadySubscribed && cleanEmail) {
      const status = await submitInstitutionalEmail(cleanEmail);
      if (status === "invalid") {
        toast({
          title: "Email Skipped",
          description: "That email looked invalid — you can add it anytime in Settings.",
        });
      } else {
        toast({
          title:
            status === "duplicate"
              ? "Email Already Registered"
              : status === "queued_offline"
                ? "Email Saved Offline"
                : "Updates Email Saved",
          description:
            status === "queued_offline"
              ? "Will sync automatically once you are back online."
              : "Synced with the NOTESCSBS academic updates registry.",
        });
      }
    }
  };

  const handleFinishWithAlerts = async () => {
    setSubmitting(true);
    try {
      await persistProfileAndEmail();
      await requestAndRegisterNotifications();
      window.dispatchEvent(new CustomEvent("notescsbs:notif-perm-changed"));
    } finally {
      setSubmitting(false);
      onComplete();
    }
  };

  const handleFinishWithoutAlerts = async () => {
    setSubmitting(true);
    try {
      await persistProfileAndEmail();
    } finally {
      setSubmitting(false);
      onComplete();
    }
  };

  return (
    <div className="container mx-auto px-4 pt-4 pb-24 max-w-lg animate-fade-in">
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest">
            <BrandLogo className="h-4 w-4" />
            <span>Step {step} of 2</span>
          </div>
          <button
            type="button"
            onClick={() => void handleFinishWithoutAlerts()}
            className="text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            Skip
          </button>
        </div>

        {step === 1 ? (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-foreground">
                Welcome to NOTESCSBS
              </h1>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                No account or password needed. Tell us your name and semester to personalize your home screen locally.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Your First Name
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tushar"
                className="h-11 rounded-xl bg-muted/30 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-primary" />
                Select Your Semester
              </label>
              {semesters.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {semesters.map((sem) => {
                    const active = (selectedSem?.id ?? selectedSemId) === sem.id;
                    return (
                      <button
                        key={sem.id}
                        type="button"
                        onClick={() => setSelectedSemId(sem.id)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          active
                            ? "border-primary bg-primary/10 text-primary shadow-sm"
                            : "border-border bg-background/60 text-foreground hover:border-primary/40"
                        }`}
                      >
                        <p className="text-xs font-black uppercase tracking-wider">{sem.name}</p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Loading semesters...</p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Default Study Focus
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "regular" as const, label: "Notes", icon: BookOpen },
                  { key: "exam" as const, label: "Exam PYQs", icon: Zap },
                  { key: "lab" as const, label: "Labs", icon: FlaskConical },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = studyFocus === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setStudyFocus(opt.key)}
                      className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                        active
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-background/60 text-muted-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="text-[11px] font-bold">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              type="button"
              onClick={() => setStep(2)}
              className="w-full h-12 rounded-2xl font-black gap-2"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight text-foreground">
                Updates &amp; Real-Time Alerts
              </h2>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                Optional email for academic updates (saved once to the NOTESCSBS registry &amp; never asked again) plus real device notifications.
              </p>
            </div>

            {!alreadySubscribed && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  Email for Academic Updates (Optional)
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@bmsce.ac.in"
                  className="h-11 rounded-xl bg-muted/30 text-sm"
                />
              </div>
            )}

            <div className="space-y-2.5">
              {[
                { key: "notes" as const, label: "New Lecture Notes & PYQs", desc: "Instant alerts when study files drop" },
                { key: "labs" as const, label: "Lab Manuals & Programs", desc: "Viva prep and experiment updates" },
                { key: "notices" as const, label: "Timetables & Circulars", desc: "CIE/SEE schedules and exam notices" },
              ].map((item) => {
                const checked = topics[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTopics((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all ${
                      checked
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background/60 opacity-70"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                    </div>
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 ${
                        checked ? "text-primary" : "text-muted-foreground/40"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <Button
                type="button"
                onClick={() => void handleFinishWithAlerts()}
                disabled={submitting}
                className="w-full h-12 rounded-2xl font-black"
              >
                {submitting ? "Saving..." : "Enable Alerts & Open App"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => void handleFinishWithoutAlerts()}
                disabled={submitting}
                className="w-full h-10 rounded-xl text-xs text-muted-foreground"
              >
                Continue without alerts for now
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
