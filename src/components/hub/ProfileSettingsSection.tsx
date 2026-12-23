import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  updateStudentProfile,
  type StudentProfile,
  type StudyFocusMode,
} from "@/lib/app-profile";
import type { Semester } from "@/lib/public-rest";
import { BookOpen, FlaskConical, GraduationCap, Zap } from "@/components/icons";

interface ProfileSettingsSectionProps {
  profile: StudentProfile;
  semesters: Semester[];
}

const FOCUS_OPTIONS: {
  key: StudyFocusMode;
  label: string;
  desc: string;
  icon: React.ElementType;
}[] = [
  { key: "regular", label: "Notes", desc: "Units & PPTs", icon: BookOpen },
  { key: "exam", label: "Exam PYQs", desc: "CIE & SEE", icon: Zap },
  { key: "lab", label: "Labs", desc: "Manuals", icon: FlaskConical },
];

export function ProfileSettingsSection({
  profile,
  semesters,
}: ProfileSettingsSectionProps) {
  const { toast } = useToast();

  return (
    <section className="p-5 rounded-2xl bg-card border border-border/80 space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <GraduationCap className="h-[18px] w-[18px]" />
        </div>
        <div>
          <h2 className="font-semibold text-sm text-foreground">Study Profile</h2>
          <p className="text-xs text-muted-foreground">
            Stored locally on this device — no login required.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="student-display-name"
          className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground"
        >
          Display Name
        </label>
        <Input
          id="student-display-name"
          value={profile.name}
          onChange={(e) => updateStudentProfile({ name: e.target.value })}
          placeholder="e.g. Tushar"
          className="h-10 rounded-xl bg-muted/30 border-border/70 text-sm"
        />
      </div>

      {semesters.length > 0 && (
        <div className="space-y-2">
          <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Active Semester
          </span>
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
                    toast({ title: `Active semester set to ${sem.name}` });
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/25 text-muted-foreground border-border/70 hover:text-foreground hover:border-border"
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
        <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Default Subject View
        </span>
        <div className="grid grid-cols-3 gap-2">
          {FOCUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = profile.studyFocus === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  updateStudentProfile({ studyFocus: opt.key });
                  toast({ title: `Default view set to ${opt.label}` });
                }}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/70 bg-muted/20 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[11px] font-semibold">{opt.label}</span>
                <span className="text-[10px] opacity-75">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
