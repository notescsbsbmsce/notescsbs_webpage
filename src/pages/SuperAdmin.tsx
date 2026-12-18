import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePortalAuth } from "@/hooks/usePortalAuth";
import { fetchSemesters, isSafeHttpUrl } from "@/lib/admin-utils";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { Header } from "@/components/Header";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { SubjectManager } from "@/components/admin/SubjectManager";
import { TeacherAdminManager } from "@/components/admin/TeacherAdminManager";
import { ResourceWorkspace } from "@/components/admin/ResourceWorkspace";
import { SecurityCenter } from "@/components/admin/SecurityCenter";
import { NotificationSender } from "@/components/admin/NotificationSender";
import {
  Bell,
  BookOpen,
  ChevronRight,
  Copy,
  Crown,
  Database,
  ExternalLink,
  FilePlus,
  Library,
  Loader2,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash,
  UserCog,
  Users,
} from "@/components/icons";

interface Subscriber {
  id: string;
  email: string;
  created_at: string;
}

interface Notice {
  id: number;
  title: string;
  description: string | null;
  file_url: string | null;
  type: string;
  created_at: string;
}

type SuperAdminView =
  | "subjects"
  | "teachers"
  | "upload"
  | "library"
  | "notices"
  | "notifications"
  | "community"
  | "security";

const SuperAdmin = () => {
  const { data: authData, isLoading: isAuthLoading } = usePortalAuth();
  const user = authData?.user ?? null;
  const isSuperAdmin = authData?.role === "super_admin";

  const [activeView, setActiveView] = useState<SuperAdminView>("subjects");
  const [isSidebarCompact, setIsSidebarCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem("notescsbs_sidebar_compact") === "true";
    } catch {
      return false;
    }
  });
  const toggleSidebarCompact = () => {
    setIsSidebarCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("notescsbs_sidebar_compact", String(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };
  const [selectedSemester, setSelectedSemester] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");

  // Notice state
  const [editingNoticeId, setEditingNoticeId] = useState<number | null>(null);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeDescription, setNoticeDescription] = useState("");
  const [noticeFileUrl, setNoticeFileUrl] = useState("");
  const [noticeType, setNoticeType] = useState("Notice");
  const [newSubscriberEmail, setNewSubscriberEmail] = useState("");

  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: semesters = [] } = useQuery({
    queryKey: ["semesters"],
    queryFn: fetchSemesters,
    staleTime: 10 * 60 * 1000,
  });

  const { data: subscribers } = useQuery({
    queryKey: ["subscribers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscribers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Subscriber[];
    },
    enabled: activeView === "community",
  });

  const { data: notices, isLoading: isLoadingNotices } = useQuery({
    queryKey: ["notices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notices")
        .select("*")
        .order("created_at", { ascending: false });
      if (error && error.code !== "42P01") throw error;
      return (data || []) as Notice[];
    },
    enabled: activeView === "notices",
  });

  const addSubscriberMutation = useMutation({
    mutationFn: async (email: string) => {
      const { error } = await supabase.from("subscribers").insert([{ email }]);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Member Enrolled", description: "Email added to institutional broadcast." });
      setNewSubscriberEmail("");
      queryClient.invalidateQueries({ queryKey: ["subscribers"] });
    },
    onError: (err: Error) => {
      toast({
        title: "Enrollment Failed",
        description: err.message || "Could not synchronize member.",
        variant: "destructive",
      });
    },
  });

  const addNoticeMutation = useMutation({
    mutationFn: async (payload: Omit<Notice, "id" | "created_at">) => {
      const { data: inserted, error } = await supabase
        .from("notices")
        .insert(payload)
        .select("id, title, description, type")
        .single();
      if (error) throw error;

      const noticeTitleText = `${payload.type || "Notice"}: ${payload.title}`;
      const noticeBodyText =
        payload.description || "A new update has been pinned to the Digital Notice Board.";
      const noticeTargetUrl = inserted?.id ? `/notices?notice=${inserted.id}` : "/notices";
      const notifCategory = payload.type.toLowerCase() === "time table" ? "exam" : "announcement";

      try {
        await (
          supabase as unknown as {
            from: (t: string) => {
              insert: (rows: Record<string, unknown>[]) => Promise<{ error: unknown }>;
            };
          }
        )
          .from("notifications")
          .insert([
            {
              title: noticeTitleText,
              message: noticeBodyText,
              category: notifCategory,
              target_url: noticeTargetUrl,
              subject_id: null,
              created_by: user?.id ?? null,
              sender_name: "Notice Board",
              is_auto: true,
            },
          ]);

        await supabase.functions.invoke("send-push-notification", {
          body: {
            title: noticeTitleText,
            message: noticeBodyText,
            targetUrl: noticeTargetUrl,
            category: notifCategory,
          },
        });
      } catch {
        // Notice is published; ignore secondary notification failures
      }
    },
    onSuccess: () => {
      toast({
        title: "Notice Published",
        description: "Live on Notice Board & students notified.",
      });
      setNoticeTitle("");
      setNoticeDescription("");
      setNoticeFileUrl("");
      setNoticeType("Notice");
      clearPublicQueryCache(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["notices"] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
    },
    onError: (err: Error) => {
      toast({ title: "Publish Failed", description: err.message, variant: "destructive" });
    },
  });

  const updateNoticeMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Omit<Notice, "id" | "created_at">;
    }) => {
      const { error } = await supabase.from("notices").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Announcement Updated",
        description: "Changes are now live on the Notice Board.",
      });
      setEditingNoticeId(null);
      setNoticeTitle("");
      setNoticeDescription("");
      setNoticeFileUrl("");
      setNoticeType("Notice");
      clearPublicQueryCache(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
    onError: (err: Error) => {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    },
  });

  const deleteNoticeMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error } = await supabase.from("notices").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_data, deletedId) => {
      toast({ title: "Notice Removed", description: "The announcement has been deleted." });
      if (editingNoticeId === deletedId) {
        setEditingNoticeId(null);
        setNoticeTitle("");
        setNoticeDescription("");
        setNoticeFileUrl("");
        setNoticeType("Notice");
      }
      clearPublicQueryCache(queryClient);
      void queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
  });

  const handleStartEditNotice = (notice: Notice) => {
    setEditingNoticeId(notice.id);
    setNoticeTitle(notice.title);
    setNoticeDescription(notice.description || "");
    setNoticeFileUrl(notice.file_url || "");
    setNoticeType(notice.type || "Notice");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEditNotice = () => {
    setEditingNoticeId(null);
    setNoticeTitle("");
    setNoticeDescription("");
    setNoticeFileUrl("");
    setNoticeType("Notice");
  };

  const handleAddNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim()) return;
    if (noticeFileUrl.trim() && !isSafeHttpUrl(noticeFileUrl.trim())) {
      toast({
        title: "Invalid URL",
        description: "Attachment URL must start with http:// or https://",
        variant: "destructive",
      });
      return;
    }
    const payload = {
      title: noticeTitle.trim(),
      description: noticeDescription.trim() || null,
      file_url: noticeFileUrl.trim() || null,
      type: noticeType,
    };
    if (editingNoticeId !== null) {
      updateNoticeMutation.mutate({ id: editingNoticeId, payload });
    } else {
      addNoticeMutation.mutate(payload);
    }
  };

  const handleExportRegistry = () => {
    if (!subscribers || subscribers.length === 0) {
      toast({
        title: "Export Unavailable",
        description: "The registry manifest is currently empty.",
        variant: "destructive",
      });
      return;
    }
    const csv = [
      "Email,Joined Date",
      ...subscribers.map((s) => `${s.email},${new Date(s.created_at || "").toISOString()}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NOTESCSBS-Registry-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast({
      title: "Registry Exported",
      description: `${subscribers.length} identities extracted successfully.`,
    });
  };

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

  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-12 text-center">
        <Shield className="h-16 w-16 text-muted-foreground/30 mb-6" />
        <h1 className="text-2xl font-bold mb-2">Super Admin Clearance Required</h1>
        <p className="text-muted-foreground mb-6 max-w-sm">
          This command portal is restricted to Super Admins only.
        </p>
        <Button onClick={() => navigate("/admin")} className="rounded-full">
          Go to Teacher Portal
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/10 selection:text-primary">
      <SEOHead
        title="Super Admin Console - Notes CSBS"
        description="Restricted super admin master console for Notes CSBS."
        canonicalPath="/super-admin"
        noindex={true}
      />
      <Header />

      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-80px)]">
        <aside
          className={`w-full bg-card border-b lg:border-b-0 lg:border-r border-border flex flex-col lg:justify-between shadow-sm lg:sticky lg:top-20 h-fit lg:h-[calc(100vh-80px)] transition-all duration-300 ${
            isSidebarCompact ? "lg:w-20 p-4 lg:px-3 lg:py-6" : "lg:w-72 p-4 sm:p-6 lg:p-8"
          }`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              {!isSidebarCompact && (
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-primary shrink-0" />
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                      Super Admin
                    </h2>
                  </div>
                  <p className="text-xl font-bold tracking-tight truncate">Master Control</p>
                </div>
              )}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggleSidebarCompact}
                className={`hidden lg:flex rounded-xl h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground ${
                  isSidebarCompact ? "mx-auto" : ""
                }`}
                title={isSidebarCompact ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isSidebarCompact ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </Button>

              <div className="flex lg:hidden items-center gap-2">
                <Button onClick={() => navigate("/admin")} variant="outline" size="sm" className="rounded-xl text-xs">
                  Teacher View
                </Button>
                <Button onClick={handleSignOut} variant="ghost" size="icon" className="rounded-xl text-destructive" title="Sign Out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-2 px-2 lg:mx-0 lg:px-0">
              <SidebarItem compact={isSidebarCompact} active={activeView === "subjects"} icon={BookOpen} label="Subjects" onClick={() => setActiveView("subjects")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "teachers"} icon={UserCog} label="Teachers & Admins" onClick={() => setActiveView("teachers")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "upload"} icon={FilePlus} label="Deploy Asset" onClick={() => setActiveView("upload")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "library"} icon={Library} label="Archive Manager" onClick={() => setActiveView("library")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "notices"} icon={Bell} label="Notice Board" onClick={() => setActiveView("notices")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "notifications"} icon={Sparkles} label="Send Alerts" onClick={() => setActiveView("notifications")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "community"} icon={Users} label="Community Hub" onClick={() => setActiveView("community")} />
              <SidebarItem compact={isSidebarCompact} active={activeView === "security"} icon={ShieldCheck} label="Security" onClick={() => setActiveView("security")} />
            </nav>
          </div>

          <div className="hidden lg:block space-y-3 pt-6">
            <Separator className="bg-border" />
            {isSidebarCompact ? (
              <div className="flex flex-col items-center gap-2">
                <div
                  title={`Super Admin: ${user?.email || ""}`}
                  className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30 text-primary font-bold text-xs uppercase"
                >
                  {user?.email?.charAt(0)}
                </div>
                <Button
                  onClick={() => navigate("/admin")}
                  variant="outline"
                  size="icon"
                  className="w-10 h-10 rounded-xl"
                  title="Preview Teacher View (/admin)"
                >
                  <Shield className="h-4 w-4" />
                </Button>
                <Button
                  onClick={handleSignOut}
                  variant="ghost"
                  size="icon"
                  className="w-10 h-10 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  title="Terminate Session"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-primary/5 border border-primary/20">
                  <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30 text-primary font-bold text-xs uppercase shrink-0">
                    {user?.email?.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest leading-none mb-1">
                      Super Admin
                    </p>
                    <p className="text-xs font-bold text-foreground/80 truncate">{user?.email}</p>
                  </div>
                </div>
                <Button
                  onClick={() => navigate("/admin")}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start rounded-xl gap-2 text-xs font-semibold overflow-hidden"
                >
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Teacher Portal</span>
                </Button>
                <Button
                  onClick={handleSignOut}
                  variant="ghost"
                  className="w-full justify-start rounded-xl gap-3 text-xs font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" /> <span>Terminate Session</span>
                </Button>
              </>
            )}
          </div>
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-12">
          {activeView === "subjects" && (
            <SubjectManager semesters={semesters} isSuperAdmin={true} />
          )}

          {activeView === "teachers" && user && (
            <TeacherAdminManager currentUserId={user.id} semesters={semesters} />
          )}

          {activeView === "security" && user && (
            <SecurityCenter
              userEmail={user.email || ""}
              onJumpToTeachers={() => setActiveView("teachers")}
            />
          )}

          {activeView === "notifications" && user && (
            <NotificationSender
              isSuperAdmin={true}
              userEmail={user.email || ""}
              userId={user.id}
            />
          )}

          {(activeView === "upload" || activeView === "library") && (
            <ResourceWorkspace
              mode={activeView}
              semesters={semesters}
              isSuperAdmin={true}
              assignedSubjectIds={[]}
              selectedSemester={selectedSemester}
              onSelectSemester={setSelectedSemester}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
          )}

          {activeView === "community" && (
            <div className="max-w-4xl mx-auto space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
                    <Users className="h-3.5 w-3.5" />
                    <span>Constituent Outreach</span>
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif leading-none">
                    Community Hub
                  </h1>
                  <p className="text-muted-foreground font-medium max-w-xl">
                    Verify institutional broadcasts and manage student mailing registries.
                  </p>
                </div>

                <Button
                  onClick={handleExportRegistry}
                  className="h-14 rounded-2xl px-8 bg-foreground text-background text-[10px] font-black uppercase tracking-widest gap-3"
                >
                  <Copy className="h-4 w-4" />
                  Export Registry ({subscribers?.length || 0})
                </Button>
              </div>

              <Card className="rounded-[32px] border border-border bg-card shadow-sm p-8">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newSubscriberEmail.trim()) {
                      addSubscriberMutation.mutate(newSubscriberEmail.trim());
                    }
                  }}
                  className="flex flex-col md:flex-row gap-4 items-end"
                >
                  <div className="flex-1 space-y-3 w-full">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-primary ml-1">
                      Manual Enrollment
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Registry Email Identifier..."
                        className="pl-14 h-14 rounded-2xl bg-muted/20 border-border text-sm font-bold"
                        value={newSubscriberEmail}
                        onChange={(e) => setNewSubscriberEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    className="h-14 rounded-2xl px-10 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest"
                    disabled={addSubscriberMutation.isPending}
                  >
                    {addSubscriberMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Enroll Member"
                    )}
                  </Button>
                </form>
              </Card>

              <div className="space-y-6 pt-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-600 border border-green-500/20">
                      <Database className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black tracking-tighter italic font-serif">
                        Institutional Response Board
                      </h2>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                        Real-time Form Synchronization
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="h-12 rounded-2xl px-6 border-green-500/30 text-green-700 text-[10px] font-black uppercase tracking-widest gap-2"
                    onClick={() =>
                      window.open(
                        "https://docs.google.com/spreadsheets/d/17A-ddjDs1u_gtD4UKsCNfcM_0GGnNcKqTopySuJfC2Y/edit?resourcekey=&gid=1810515499#gid=1810515499",
                        "_blank",
                        "noopener,noreferrer"
                      )
                    }
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Board
                  </Button>
                </div>

                <div className="rounded-2xl sm:rounded-[48px] border-2 border-border bg-card overflow-hidden shadow-2xl h-[500px] sm:h-[950px] relative group transition-all duration-700 hover:border-green-500/20">
                  <iframe
                    src="https://docs.google.com/spreadsheets/d/17A-ddjDs1u_gtD4UKsCNfcM_0GGnNcKqTopySuJfC2Y/edit?resourcekey=&gid=1810515499#gid=1810515499"
                    className="w-full h-full border-none grayscale-[0.3] hover:grayscale-0 transition-all duration-700 scale-[1.01]"
                    title="Institutional Response Registry"
                  />
                  <div className="absolute inset-0 pointer-events-none border-[32px] border-card rounded-[48px] opacity-100 transition-opacity"></div>
                  <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-card to-transparent pointer-events-none opacity-80"></div>
                </div>
              </div>
            </div>
          )}

          {activeView === "notices" && (
            <div className="max-w-4xl mx-auto space-y-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
                    <Bell className="h-3.5 w-3.5" />
                    <span>Broadcast Management</span>
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif leading-none">
                    Notice Board
                  </h1>
                  <p className="text-muted-foreground font-medium max-w-xl">
                    Publish, edit, and preview circulars, syllabi, and timetables for the entire student body.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.open("/notices", "_blank", "noopener,noreferrer")}
                  className="h-11 rounded-2xl px-5 font-bold gap-2 shrink-0"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Notice Board
                </Button>
              </div>

              <Card className="rounded-[32px] border border-border bg-card shadow-sm p-8">
                <form onSubmit={handleAddNotice} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                        Title
                      </Label>
                      <Input
                        placeholder="Exam Timetable 2026..."
                        className="h-14 rounded-2xl bg-muted/20 border-border text-sm font-bold"
                        value={noticeTitle}
                        onChange={(e) => setNoticeTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                        Category
                      </Label>
                      <Select value={noticeType} onValueChange={setNoticeType}>
                        <SelectTrigger className="h-14 rounded-2xl bg-muted/20 border-border font-bold">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Notice">Notice / Circular</SelectItem>
                          <SelectItem value="Syllabus">Syllabus</SelectItem>
                          <SelectItem value="Time Table">Time Table</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Description (Optional)
                    </Label>
                    <Input
                      placeholder="Additional details..."
                      className="h-14 rounded-2xl bg-muted/20 border-border text-sm font-bold"
                      value={noticeDescription}
                      onChange={(e) => setNoticeDescription(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Attachment URL (Optional)
                    </Label>
                    <Input
                      placeholder="https://drive.google.com/..."
                      className="h-14 rounded-2xl bg-muted/20 border-border text-sm font-bold"
                      value={noticeFileUrl}
                      onChange={(e) => setNoticeFileUrl(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="submit"
                      className="h-14 rounded-2xl px-10 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest"
                      disabled={addNoticeMutation.isPending || updateNoticeMutation.isPending}
                    >
                      {addNoticeMutation.isPending || updateNoticeMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : editingNoticeId !== null ? (
                        "Save Changes"
                      ) : (
                        "Publish Announcement"
                      )}
                    </Button>
                    {editingNoticeId !== null && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancelEditNotice}
                        className="h-14 rounded-2xl px-8 text-[10px] font-black uppercase tracking-widest"
                      >
                        Cancel Edit
                      </Button>
                    )}
                  </div>
                </form>
              </Card>

              <div className="space-y-4">
                <h3 className="text-xl font-bold">Active Announcements</h3>
                <div className="grid gap-4">
                  {isLoadingNotices ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                    ))
                  ) : notices && notices.length > 0 ? (
                    notices.map((notice) => (
                      <div
                        key={notice.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border bg-card/50 transition-colors ${
                          editingNoticeId === notice.id ? "border-primary bg-primary/5" : "border-border"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge
                              variant="outline"
                              className="text-[9px] uppercase tracking-widest bg-primary/10 text-primary border-primary/20"
                            >
                              {notice.type}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(notice.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-bold truncate">{notice.title}</h4>
                          {notice.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                              {notice.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {notice.file_url && isSafeHttpUrl(notice.file_url) && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                window.open(notice.file_url || "", "_blank", "noopener,noreferrer")
                              }
                              className="h-9 rounded-xl px-3 text-xs font-bold gap-1.5"
                              title="Open attachment in new tab"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Open</span>
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleStartEditNotice(notice)}
                            className="text-primary hover:bg-primary/10 shrink-0"
                            title="Edit announcement"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteNoticeMutation.mutate(notice.id)}
                            className="text-destructive hover:bg-destructive/10 shrink-0"
                            disabled={deleteNoticeMutation.isPending}
                            title="Delete announcement"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 border border-dashed border-border rounded-3xl text-muted-foreground text-sm">
                      No notices published yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

interface SidebarItemProps {
  active: boolean;
  compact?: boolean;
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}

const SidebarItem = ({ active, compact = false, icon: Icon, label, onClick }: SidebarItemProps) => (
  <button
    onClick={onClick}
    title={compact ? label : undefined}
    className={`w-full flex items-center rounded-xl sm:rounded-2xl transition-all group shrink-0 ${
      compact ? "lg:justify-center lg:px-2 px-4 py-3" : "justify-between px-4 sm:px-5 py-3"
    } ${
      active
        ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/25"
        : "hover:bg-muted/40 text-muted-foreground font-semibold hover:text-foreground"
    }`}
  >
    <div className="flex items-center gap-3">
      <Icon className={`h-4 w-4 shrink-0 ${active ? "text-primary-foreground" : "opacity-60 group-hover:opacity-100"}`} />
      <span className={`text-[11px] uppercase tracking-widest ${compact ? "lg:hidden" : ""}`}>{label}</span>
    </div>
    {active && !compact && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-primary-foreground" />}
  </button>
);

export default SuperAdmin;
