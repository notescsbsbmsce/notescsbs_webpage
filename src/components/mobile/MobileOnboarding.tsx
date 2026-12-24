import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Semester } from "@/lib/public-rest";
import { getStudentProfile, updateStudentProfile } from "@/lib/app-profile";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  Info,
} from "@/components/icons";

interface MobileOnboardingProps {
  semesters?: Semester[];
  onComplete: () => void;
}

/**
 * Screen 01 (Welcome) -> Screen 02 (Semester Setup).
 * Strictly zero compulsory registration, email, or notification prompt on first launch.
 */
export function MobileOnboarding({ semesters = [], onComplete }: MobileOnboardingProps) {
  const navigate = useNavigate();
  const initial = getStudentProfile();
  const [step, setStep] = useState<"welcome" | "setup">("welcome");
  const [selectedSemId, setSelectedSemId] = useState<number | null>(
    initial.activeSemesterId ?? (semesters.find((s) => s.order === 5)?.id ?? semesters[0]?.id ?? null)
  );

  const activeSem =
    semesters.find((s) => s.id === selectedSemId) ??
    semesters.find((s) => s.order === 5) ??
    semesters[0] ??
    null;

  const semRangeNote = (() => {
    if (semesters.length === 0) return "";
    const orders = semesters.map((s) => s.order).sort((a, b) => a - b);
    const min = orders[0];
    const max = orders[orders.length - 1];
    return min === max
      ? `Semester ${min} is currently listed on the website.`
      : `Semesters ${min} to ${max} are currently listed on the website.`;
  })();

  const handleBrowseAll = () => {
    updateStudentProfile({ onboardingDone: true });
    onComplete();
    navigate("/courses");
  };

  const handleContinue = () => {
    if (activeSem) {
      updateStudentProfile({
        activeSemesterId: activeSem.id,
        activeSemesterOrder: activeSem.order,
        activeSemesterName: activeSem.name,
        onboardingDone: true,
      });
    } else {
      updateStudentProfile({ onboardingDone: true });
    }
    onComplete();
  };

  if (step === "welcome") {
    return (
      <div className="min-h-[100dvh] bg-background text-foreground flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] max-w-md mx-auto">
        {/* Top Wordmark */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-7 w-7" />
            <span className="text-[17px] font-bold tracking-tight lowercase">
              notes<span className="font-normal text-muted-foreground">csbs</span>
            </span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            BMSCE · CSBS
          </span>
        </div>

        {/* Calm Editorial Study Card Illustration (zero fake course record) */}
        <div className="my-8 space-y-8">
          <div className="relative mx-auto w-full rounded-lg bg-secondary/45 border border-border p-7 flex items-center justify-center overflow-hidden">
            <div className="relative w-48 h-52">
              <div
                aria-hidden="true"
                className="absolute inset-x-4 inset-y-2 rounded-md bg-primary rotate-[8deg] opacity-95"
              />
              <div className="relative h-full w-full rounded-md bg-card border border-border p-5 flex flex-col justify-between -rotate-[5deg]">
                <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  CSBS / Study Notes
                </span>
                <div className="space-y-2">
                  <p className="text-xl font-bold leading-tight tracking-tight text-foreground">
                    Semester Notes &amp; PYQs
                  </p>
                  <div className="h-px w-full bg-border" />
                  <div className="h-px w-4/5 bg-border" />
                </div>
                <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Unit-wise
                </span>
              </div>
              <div className="absolute -bottom-3 -right-5 flex items-center gap-2 rounded-md bg-card border border-border px-3 py-2">
                <BookMarked className="h-3.5 w-3.5 text-primary shrink-0" />
                <div className="leading-tight">
                  <p className="text-[10px] font-bold text-foreground">Saved for later</p>
                  <p className="text-[9px] text-muted-foreground">Ready when you are</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-[30px] font-bold leading-[1.12] tracking-tight text-foreground">
              Everything you need to study.
            </h1>
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              Lecture notes, question papers and lab resources for your semester, all in one place.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Button
            type="button"
            onClick={() => setStep("setup")}
            className="w-full h-12 rounded-md font-semibold text-sm justify-between px-5"
          >
            <span>Choose semester</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleBrowseAll}
            className="w-full h-11 rounded-md font-semibold text-sm border-border bg-card"
          >
            Browse all semesters
          </Button>
          <p className="text-center text-[11px] text-muted-foreground pt-1">
            Built by CSBS students, for CSBS students.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] max-w-md mx-auto">
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setStep("welcome")}
          className="inline-flex items-center gap-2 min-h-[40px] rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary/40 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            Your Study Profile
          </p>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">
            Which semester are you in?
          </h1>
          <p className="text-sm text-muted-foreground">
            We&apos;ll show your subjects first. Change this anytime.
          </p>
        </div>

        {/* Fixed Institution Card */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">College &amp; branch</p>
          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3.5">
            <div>
              <p className="text-sm font-semibold text-foreground">
                BMS College of Engineering
              </p>
              <p className="text-xs text-muted-foreground">
                Computer Science &amp; Business Systems
              </p>
            </div>
            <Check className="h-4 w-4 text-primary shrink-0" />
          </div>
        </div>

        {/* Real Semester Tiles */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-foreground">Select semester</p>
          {semesters.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5">
              {semesters.map((sem) => {
                const selected = activeSem?.id === sem.id;
                const padded = String(sem.order).padStart(2, "0");
                return (
                  <button
                    key={sem.id}
                    type="button"
                    onClick={() => setSelectedSemId(sem.id)}
                    className={`relative rounded-md border p-3.5 text-left transition-colors min-h-[84px] flex flex-col justify-between ${
                      selected
                        ? "border-primary bg-secondary text-foreground"
                        : "border-border bg-card text-foreground hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Semester
                      </span>
                      {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                    </div>
                    <span className="text-2xl font-bold tracking-tight tabular-nums">
                      {padded}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
              Loading available semesters from the live catalog...
            </div>
          )}

          {semRangeNote && (
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>{semRangeNote}</span>
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2.5 pt-8">
        <Button
          type="button"
          onClick={handleContinue}
          className="w-full h-12 rounded-md font-semibold text-sm justify-between px-5"
        >
          <span>Continue</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          No sign-in required to access notes.
        </p>
      </div>
    </div>
  );
}
