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
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SubjectManager } from "@/components/admin/SubjectManager";
import { ResourceWorkspace } from "@/components/admin/ResourceWorkspace";
import {
  BookOpen,
  ChevronRight,
  Crown,
  FilePlus,
  FlaskConical,
  GraduationCap,
  Library,
  Loader2,
  LogOut,
  Shield,
} from "lucide-react";

const Admin = () => {
  const { data: authData, isLoading: isAuthLoading } = usePortalAuth();
  const user = authData?.user ?? null;
  const role = authData?.role ?? null;
  const isSuperAdmin = role === "super_admin";

  const [activeView, setActiveView] = useState<"upload" | "library" | "subjects">("upload");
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
      <Header />

      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-80px)]">
        <aside className="w-full lg:w-72 bg-card border-b lg:border-b-0 lg:border-r border-border p-4 sm:p-6 lg:p-8 flex flex-col lg:justify-between shadow-sm lg:sticky lg:top-20 h-fit lg:h-[calc(100vh-80px)]">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Shield className="h-3.5 w-3.5 text-primary" />
                  <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary opacity-80">
                    Teacher Portal
                  </h2>
                </div>
                <p className="text-xl font-bold tracking-tight">Subject Workspace</p>
              </div>
              <div className="flex lg:hidden items-center gap-2">
                {isSuperAdmin && (
                  <Button
                    onClick={() => navigate("/super-admin")}
                    variant="outline"
                    size="sm"
                    className="rounded-xl text-xs border-amber-500/30 text-amber-500"
                  >
                    Super Admin
                  </Button>
                )}
                <Button onClick={handleSignOut} variant="ghost" size="icon" className="rounded-xl text-destructive" title="Sign Out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-2 px-2 lg:mx-0 lg:px-0">
              <SidebarItem
                active={activeView === "upload"}
                icon={FilePlus}
                label="Upload Material"
                onClick={() => setActiveView("upload")}
              />
              <SidebarItem
                active={activeView === "library"}
                icon={Library}
                label="Manage Uploads"
                onClick={() => setActiveView("library")}
              />
              <SidebarItem
                active={activeView === "subjects"}
                icon={BookOpen}
                label="My Subjects"
                onClick={() => setActiveView("subjects")}
              />
            </nav>
          </div>

          <div className="hidden lg:block space-y-3 pt-6">
            <Separator className="bg-border" />
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-muted/30 border border-border">
              <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center border border-border text-primary font-bold text-xs uppercase shadow-sm">
                {user?.email?.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">
                  {isSuperAdmin ? "Super Admin (Preview)" : "Teacher Admin"}
                </p>
                <p className="text-xs font-bold text-foreground/80 truncate">{user?.email}</p>
              </div>
            </div>

            {isSuperAdmin && (
              <Button
                onClick={() => navigate("/super-admin")}
                variant="outline"
                size="sm"
                className="w-full justify-start rounded-xl gap-2 text-xs font-bold border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
              >
                <Crown className="h-3.5 w-3.5" />
                Open Super Admin (/super-admin)
              </Button>
            )}

            <Button
              onClick={handleSignOut}
              variant="ghost"
              className="w-full justify-start rounded-xl gap-3 text-xs font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" /> <span>Terminate Session</span>
            </Button>
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-12 space-y-8">
          {/* Quick Allotted Subjects Strip for Teachers */}
          {role === "admin" && activeView !== "subjects" && (
            <div className="max-w-6xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                  Your Allotted Subjects ({allottedSubjects.length})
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
                        className={`text-left p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border bg-card hover:border-primary/30"
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          {mode === "lab" ? (
                            <FlaskConical className="h-4 w-4" />
                          ) : mode === "tutorial" ? (
                            <GraduationCap className="h-4 w-4" />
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
          ) : (
            <ResourceWorkspace
              mode={activeView}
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
        </main>
      </div>
    </div>
  );
};

interface SidebarItemProps {
  active: boolean;
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}

const SidebarItem = ({ active, icon: Icon, label, onClick }: SidebarItemProps) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-between px-4 sm:px-5 py-3 rounded-xl sm:rounded-2xl transition-all group shrink-0 ${
      active
        ? "bg-muted/40 border border-border text-primary font-black shadow-sm"
        : "hover:bg-muted/20 text-muted-foreground font-bold hover:text-foreground"
    }`}
  >
    <div className="flex items-center gap-3">
      <Icon className={`h-4 w-4 ${active ? "text-primary" : "opacity-40 group-hover:opacity-100"}`} />
      <span className="text-[11px] uppercase tracking-widest">{label}</span>
    </div>
    {active && <ChevronRight className="h-3 w-3" />}
  </button>
);

export default Admin;
