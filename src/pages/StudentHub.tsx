import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ProfileSettingsSection } from "@/components/hub/ProfileSettingsSection";
import { ExamCountdownSection } from "@/components/hub/ExamCountdownSection";
import { NotificationsEmailSection } from "@/components/hub/NotificationsEmailSection";
import { AppearanceSyncSection } from "@/components/hub/AppearanceSyncSection";
import { AboutNotesSection } from "@/components/hub/AboutNotesSection";
import {
  APP_PROFILE_EVENT,
  getStudentProfile,
  type StudentProfile,
} from "@/lib/app-profile";
import { fetchPublicSemesters, type Semester } from "@/lib/public-rest";
import { HubIcon, Info, Settings } from "@/components/icons";

type HubTab = "settings" | "about";

export default function StudentHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: HubTab =
    searchParams.get("tab") === "about" ? "about" : "settings";
  const [profile, setProfile] = useState<StudentProfile>(() =>
    getStudentProfile()
  );

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  useEffect(() => {
    const syncProfile = () => setProfile(getStudentProfile());
    window.addEventListener(APP_PROFILE_EVENT, syncProfile);
    return () => window.removeEventListener(APP_PROFILE_EVENT, syncProfile);
  }, []);

  const setTab = (tab: HubTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "about") {
      next.set("tab", "about");
    } else {
      next.delete("tab");
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title={
          activeTab === "about"
            ? "About NOTESCSBS · BMSCE CSBS"
            : "Settings · NOTESCSBS"
        }
        description="Personalize your study profile, semester, notifications, display mode, and explore About, Privacy & Community links for NOTESCSBS."
        canonicalPath="/hub"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-6 pb-24 max-w-2xl space-y-5">
        {/* Clean Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <HubIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
              Student Hub
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight leading-tight">
              {activeTab === "about" ? "About & Legal" : "Settings"}
            </h1>
          </div>
        </div>

        {/* Segmented Tabs: Settings | About */}
        <div
          role="tablist"
          aria-label="Hub sections"
          className="grid grid-cols-2 p-1 rounded-2xl bg-muted/60 border border-border/70"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === "settings"}
            onClick={() => setTab("settings")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "settings"
                ? "bg-background text-foreground shadow-sm border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === "about"}
            onClick={() => setTab("about")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "about"
                ? "bg-background text-foreground shadow-sm border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Info className="h-4 w-4" />
            <span>About</span>
          </button>
        </div>

        {activeTab === "settings" ? (
          <div className="space-y-4">
            <ProfileSettingsSection profile={profile} semesters={semesters} />
            <ExamCountdownSection profile={profile} />
            <NotificationsEmailSection />
            <AppearanceSyncSection />
          </div>
        ) : (
          <AboutNotesSection />
        )}
      </main>

      <Footer />
    </div>
  );
}
