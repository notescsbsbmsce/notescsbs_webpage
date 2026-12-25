import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePortalAuth } from "@/hooks/usePortalAuth";
import { fetchSemesters, isSafeHttpUrl } from "@/lib/admin-utils";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { AdminPanel, type PanelView } from "@/components/admin/AdminPanel";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { SubjectManager } from "@/components/admin/SubjectManager";
import { SyllabusManager } from "@/components/admin/SyllabusManager";
import { TeacherAdminManager } from "@/components/admin/TeacherAdminManager";
import { ResourceWorkspace } from "@/components/admin/ResourceWorkspace";
import { SecurityCenter } from "@/components/admin/SecurityCenter";
import { NotificationSender } from "@/components/admin/NotificationSender";
import {
  Copy,
  Database,
  ExternalLink,
  Loader2,
  Mail,
  Pencil,
  Shield,
  Trash,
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



const SuperAdmin = () => {
  const { data: authData, isLoading: isAuthLoading } = usePortalAuth();
  const user = authData?.user ?? null;
  const isSuperAdmin = authData?.role === "super_admin";

  const [activeView, setActiveView] = useState<PanelView>("subjects");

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

      // Postgres trigger `trg_auto_notify_notice_added` already inserts the in-app notification row;
      // only invoke Web Push here to avoid duplicate notification rows.
      try {
        await supabase.functions.invoke("send-push-notification", {
          body: {
            title: noticeTitleText,
            message: noticeBodyText,
            targetUrl: noticeTargetUrl,
            category: notifCategory,
          },
        });
      } catch {
        // Notice is published; ignore secondary Web Push failures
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
      await supabase
        .from("notifications")
        .delete()
        .eq("target_url", `/notices?notice=${id}`);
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
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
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
    if (noticeFileUrl.trim() && (!isSafeHttpUrl(noticeFileUrl.trim()) || noticeFileUrl.trim().toLowerCase().startsWith("http://"))) {
      toast({
        title: "Invalid URL",
        description: "Attachment URL must start with https:// so it loads securely in web and mobile apps.",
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
      title: "Subscriber list exported",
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
      <AdminPanel
        superPanel={true}
        canSwitch={isSuperAdmin}
        email={user?.email}
        view={activeView}
        change={setActiveView}
        signOut={handleSignOut}
      >
          {activeView === "subjects" && (
            <SubjectManager semesters={semesters} isSuperAdmin={true} />
          )}

          {activeView === "syllabus" && (
            <SyllabusManager
              semesters={semesters}
              isSuperAdmin={true}
              selectedSemester={selectedSemester}
              onSelectSemester={setSelectedSemester}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
            />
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
              <div className="flex flex-col md:flex-row md:items-end justify-end gap-6">

                <Button
                  onClick={handleExportRegistry}
                  className="h-14 rounded-2xl px-8 bg-foreground text-background text-[10px] font-black uppercase tracking-widest gap-3"
                >
                  <Copy className="h-4 w-4" />
                  Export CSV ({subscribers?.length || 0})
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
                        placeholder="Email address"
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
                    title="Student feedback"
                  />
                  <div className="absolute inset-0 pointer-events-none border-[32px] border-card rounded-[48px] opacity-100 transition-opacity"></div>
                  <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-card to-transparent pointer-events-none opacity-80"></div>
                </div>
              </div>
            </div>
          )}

          {activeView === "notices" && (
            <div className="max-w-4xl mx-auto space-y-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-end gap-4">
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
      </AdminPanel>
    </div>
  );
};

export default SuperAdmin;
