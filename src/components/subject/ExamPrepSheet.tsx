import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent, DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  formatIsoDate,
  generateExamChecklistTasks,
} from "@/lib/app-planner";
import { ArrowLeft, ArrowRight, Check } from "@/components/icons";

interface ExamPrepSheetProps {
  open: boolean;
  onClose: () => void;
  subjectId: number;
  subjectName: string;
}

const EXAM_TYPES = ["CIE 1", "CIE 2", "CIE 3", "SEE"] as const;
const ALL_UNITS = ["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"];

/**
 * Screen 10 - Exam Study Checklist.
 * Deterministic, user-controlled, deduplicated task builder (zero AI required).
 */
export function ExamPrepSheet({
  open,
  onClose,
  subjectId,
  subjectName,
}: ExamPrepSheetProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [examType, setExamType] = useState<(typeof EXAM_TYPES)[number]>("CIE 3");
  const [selectedUnits, setSelectedUnits] = useState<string[]>(["Unit 4", "Unit 5"]);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includePyqs, setIncludePyqs] = useState(true);
  const [includeRevise, setIncludeRevise] = useState(true);
  const [targetDate, setTargetDate] = useState<string>(() => formatIsoDate(new Date()));

  const toggleUnit = (unit: string) => {
    setSelectedUnits((prev) =>
      prev.includes(unit) ? prev.filter((u) => u !== unit) : [...prev, unit]
    );
  };

  const taskCount =
    selectedUnits.length * (Number(includeNotes) + Number(includeRevise)) +
    Number(includePyqs);

  const handleAddTasks = () => {
    if (taskCount === 0) {
      toast({
        title: "Select at least one item",
        description: "Choose units or task types to add to your planner.",
      });
      return;
    }
    const result = generateExamChecklistTasks({
      subjectId,
      subjectName,
      examType,
      units: selectedUnits,
      includeNotes,
      includePyqs,
      includeRevise,
      targetDate: targetDate || formatIsoDate(new Date()),
    });

    toast({
      title:
        result.added > 0
          ? `Added ${result.added} ${result.added === 1 ? "task" : "tasks"} to Planner`
          : "Already in Planner",
      description:
        result.skipped > 0
          ? `${result.skipped} duplicate ${result.skipped === 1 ? "task" : "tasks"} skipped.`
          : "Check off tasks directly inside your Study Planner.",
    });
    onClose();
    navigate("/planner");
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="w-screen max-w-none sm:max-w-lg h-[100dvh] sm:h-[88vh] p-0 gap-0 rounded-none sm:rounded-lg border-0 sm:border border-border bg-background flex flex-col overflow-hidden [&>button]:hidden">
        <DialogDescription className="sr-only">Choose an exam date and units to add revision tasks to your planner.</DialogDescription>
        <div className="flex h-14 items-center px-4 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-medium text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Study plan</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground truncate">
              {subjectName}
            </p>
            <DialogTitle className="text-[28px] font-bold tracking-tight leading-tight">
              Exam preparation
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Build a checklist around your own exam syllabus.
            </p>
          </div>

          {/* Exam Type */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-foreground">Exam type</p>
            <div className="flex gap-2">
              {EXAM_TYPES.map((et) => {
                const active = examType === et;
                return (
                  <button
                    key={et}
                    type="button"
                    onClick={() => setExamType(et)}
                    className={`px-3.5 py-2 rounded-md border text-xs font-semibold min-h-[38px] transition-colors ${
                      active
                        ? "border-primary bg-secondary text-secondary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {et}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Study Date */}
          <div className="space-y-2">
            <label
              htmlFor="exam-prep-date"
              className="block text-xs font-bold text-foreground"
            >
              Schedule date
            </label>
            <Input
              id="exam-prep-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-10 rounded-md bg-card border-border text-sm"
            />
          </div>

          {/* Units in Syllabus (User-Controlled) */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-foreground">Choose units in your syllabus</p>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {ALL_UNITS.map((unit) => {
                const checked = selectedUnits.includes(unit);
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => toggleUnit(unit)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-3 min-h-[48px] text-left hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                          checked
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-border bg-background"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className="text-sm font-medium text-foreground">{unit}</span>
                    </div>
                    {checked && (
                      <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                        Selected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Task Types */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-foreground">What to include</p>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {[
                {
                  label: "Read lecture notes",
                  checked: includeNotes,
                  toggle: () => setIncludeNotes((v) => !v),
                },
                {
                  label: "Attempt past papers",
                  checked: includePyqs,
                  toggle: () => setIncludePyqs((v) => !v),
                },
                {
                  label: "Revise weak topics",
                  checked: includeRevise,
                  toggle: () => setIncludeRevise((v) => !v),
                },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={opt.toggle}
                  className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[48px] text-left hover:bg-muted/40 transition-colors"
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                      opt.checked
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {opt.checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="text-sm font-medium text-foreground">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <Button
              type="button"
              onClick={handleAddTasks}
              disabled={taskCount === 0}
              className="w-full h-12 rounded-md text-sm font-semibold justify-between px-5"
            >
              <span>
                Add {taskCount} {taskCount === 1 ? "task" : "tasks"} to planner
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              You control the exam syllabus and dates. Duplicates are automatically skipped.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
