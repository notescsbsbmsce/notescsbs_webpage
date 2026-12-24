import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePortalAuth } from "@/hooks/usePortalAuth";
import {
  fetchSemesters,
  getSubjectModeLabel,
  normalizeSubjectMode,
  type Subject,
} from "@/lib/admin-utils";
import { AdminPanel, type TeacherView } from "@/components/admin/AdminPanel";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SubjectManager } from "@/components/admin/SubjectManager";
import { SyllabusManager } from "@/components/admin/SyllabusManager";
import { ResourceWorkspace } from "@/components/admin/ResourceWorkspace";
import { NotificationSender } from "@/components/admin/NotificationSender";
import {
  BookOpen,
  FlaskConical,
  Layers,
  Loader2,
  Shield,
} from "@/components/icons";

const Admin = () => {
  const { data: authData, isLoading: isAuthLoading } = usePortalAuth();
  const user = authData?.user ?? null;
  const role = authData?.role ?? null;
  const isSuperAdmin = role === "super_admin";

  const [activeView, setActiveView] = useState<TeacherView>("upload");
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");


  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: semesters = [] } = useQuery({
    queryKey: ["semesters"],
    queryFn: fetchSemesters,
    staleTime: 10 * 60 * 1000,
  });

  // Single joined query for teacher's allotted subjects (eliminates sequential waterfall)
  const { data: allottedSubjects = [], isLoading: isLoadingAllotted } = useQuery({
    queryKey: ["teacher-allotted-subjects", user?.id],
    queryFn: async () => {
      if (!user?.id) return [] as Subject[];
      const { data, error } = await supabase
        .from("admin_subject_permissions")
        .select("subject_id, subjects(*)")
        .eq("user_id", user.id);
      if (error) throw error;
      return (data || [])
        .map((row) => row.subjects as unknown as Subject | null)
        .filter((s): s is Subject => Boolean(s))
        .sort((a, b) => a.semester_id - b.semester_id || a.code.localeCompare(b.code));
    },
    enabled: !!user?.id && role === "admin",
    staleTime: 2 * 60 * 1000,
  });

  const assignedSubjectIds = useMemo(
    () => allottedSubjects.map((s) => s.id),
    [allottedSubjects]
  );

  const semesterMap = useMemo(() => {
    const map = new Map<number, string>();
    semesters.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [semesters]);

  // Auto-select first allotted subject for a fast 1-click teacher workflow, and reset if unassigned
  useEffect(() => {
    if (role !== "admin") return;
    if (allottedSubjects.length === 0) {
      if (selectedSubject) setSelectedSubject("");
      return;
    }
    const stillValid = allottedSubjects.some((s) => s.id.toString() === selectedSubject);
    if (!selectedSubject || !stillValid) {
      const first = allottedSubjects[0];
      setSelectedSemester(first.semester_id.toString());
      setSelectedSubject(first.id.toString());
    }
  }, [role, allottedSubjects, selectedSubject]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    navigate("/auth");
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!role) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-12 text-center">
        <Shield className="h-16 w-16 text-muted-foreground/30 mb-6" />
        <h1 className="text-2xl font-bold mb-2">Restricted Access</h1>
        <p className="text-muted-foreground mb-8 max-w-sm">
          You do not have teacher or admin clearance for this portal.
        </p>
        <Button onClick={handleSignOut} variant="ghost" className="rounded-full">
          Sign Out
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/10 selection:text-primary">
      <SEOHead
        title="Teacher Portal - Notes CSBS"
        description="Restricted teacher workspace for Notes CSBS."
        canonicalPath="/admin"
        noindex={true}
      />
      <AdminPanel
        superPanel={false}
        canSwitch={isSuperAdmin}
        email={user?.email}
        view={activeView}
        change={setActiveView}
        signOut={handleSignOut}
      >
          {/* Quick Allotted Subjects Strip for Teachers */}
          {role === "admin" && (activeView === "upload" || activeView === "library" || activeView === "syllabus") && (
            <div className="max-w-6xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                  Your subjects ({allottedSubjects.length})
                </span>
                {isLoadingAllotted && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
              </div>

              {allottedSubjects.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {allottedSubjects.map((sub) => {
                    const isSelected = selectedSubject === sub.id.toString();
                    const mode = normalizeSubjectMode(sub);
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setSelectedSemester(sub.semester_id.toString());
                          setSelectedSubject(sub.id.toString());
                        }}
                        aria-pressed={isSelected}
                        className={`text-left p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border bg-card hover:border-primary/30"
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          {mode === "lab" ? (
                            <FlaskConical className="h-4 w-4" />
                          ) : mode === "integrated" ? (
                            <Layers className="h-4 w-4" />
                          ) : (
                            <BookOpen className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-primary">
                              {sub.code}
                            </span>
                            <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                              {semesterMap.get(sub.semester_id) || `Sem ${sub.semester_id}`}
                            </Badge>
                            <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                              {getSubjectModeLabel(mode)}
                            </Badge>
                          </div>
                          <p className="text-xs font-bold truncate mt-0.5">{sub.name}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeView === "subjects" ? (
            <SubjectManager
              semesters={semesters}
              isSuperAdmin={isSuperAdmin}
              assignedSubjectIds={assignedSubjectIds}
            />
          ) : activeView === "syllabus" ? (
            <SyllabusManager
              semesters={semesters}
              isSuperAdmin={isSuperAdmin}
              allottedSubjects={allottedSubjects}
              selectedSemester={selectedSemester}
              onSelectSemester={setSelectedSemester}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          ) : activeView === "notifications" && user ? (
            <NotificationSender
              isSuperAdmin={isSuperAdmin}
              userEmail={user.email || ""}
              userId={user.id}
              subjects={allottedSubjects}
            />
          ) : (
            <ResourceWorkspace
              mode={activeView === "library" ? "library" : "upload"}
              semesters={semesters}
              isSuperAdmin={isSuperAdmin}
              assignedSubjectIds={assignedSubjectIds}
              allottedSubjects={allottedSubjects}
              selectedSemester={selectedSemester}
              onSelectSemester={setSelectedSemester}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          )}
      </AdminPanel>
    </div>
  );
};

export default Admin;
