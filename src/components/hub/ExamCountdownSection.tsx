import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { updateStudentProfile, type StudentProfile } from "@/lib/app-profile";
import { Calendar } from "@/components/icons";

interface ExamCountdownSectionProps {
  profile: StudentProfile;
}

export function ExamCountdownSection({ profile }: ExamCountdownSectionProps) {
  const { toast } = useToast();
  const [examLabel, setExamLabel] = useState(profile.examCountdown?.label || "");
  const [examDate, setExamDate] = useState(profile.examCountdown?.date || "");

  useEffect(() => {
    setExamLabel(profile.examCountdown?.label || "");
    setExamDate(profile.examCountdown?.date || "");
  }, [profile.examCountdown?.label, profile.examCountdown?.date]);

  const handleSaveCountdown = () => {
    if (!examLabel.trim() || !examDate) {
      updateStudentProfile({ examCountdown: null });
      toast({ title: "Exam countdown cleared" });
      return;
    }
    updateStudentProfile({
      examCountdown: { label: examLabel.trim(), date: examDate },
    });
    toast({
      title: "Exam countdown saved",
      description: `${examLabel.trim()} pinned to Home.`,
    });
  };

  return (
    <section className="p-5 rounded-2xl bg-card border border-border/80 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <Calendar className="h-[18px] w-[18px]" />
        </div>
        <div>
          <h2 className="font-semibold text-sm text-foreground">Exam Countdown</h2>
          <p className="text-xs text-muted-foreground">
            Pin an upcoming CIE, lab exam, or SEE date on Home.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Input
          value={examLabel}
          onChange={(e) => setExamLabel(e.target.value)}
          placeholder="e.g. CIE-3 Exams"
          className="h-10 rounded-xl bg-muted/30 border-border/70 text-sm"
        />
        <Input
          type="date"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
          className="h-10 rounded-xl bg-muted/30 border-border/70 text-sm"
        />
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={handleSaveCountdown}
          className="rounded-xl px-4 h-9 text-xs font-semibold"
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
              toast({ title: "Exam countdown cleared" });
            }}
            className="rounded-xl h-9 text-xs text-muted-foreground"
          >
            Clear
          </Button>
        )}
      </div>
    </section>
  );
}
