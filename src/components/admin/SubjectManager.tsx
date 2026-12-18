import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  deleteSubjectStorageFiles,
  getSubjectModeLabel,
  normalizeSubjectMode,
  type Semester,
  type Subject,
  type SubjectMode,
} from "@/lib/admin-utils";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "@/components/icons";

interface SubjectManagerProps {
  semesters: Semester[];
  isSuperAdmin: boolean;
  assignedSubjectIds?: number[];
}

export function SubjectManager({
  semesters,
  isSuperAdmin,
  assignedSubjectIds = [],
}: SubjectManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filterSemester, setFilterSemester] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Add subject state (Super Admin)
  const [isAddOpen, setIsAddOpen] = useState(true);
  const [newSemId, setNewSemId] = useState<string>(semesters[0]?.id.toString() || "");
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newMode, setNewMode] = useState<SubjectMode>("theory");

  useEffect(() => {
    if (!newSemId && semesters.length > 0) {
      setNewSemId(semesters[0].id.toString());
    }
  }, [newSemId, semesters]);

  // Edit subject state (Super Admin)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editSemId, setEditSemId] = useState<string>("");
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editMode, setEditMode] = useState<SubjectMode>("theory");

  // Delete subject state (Super Admin)
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  const { data: allSubjects, isLoading } = useQuery({
    queryKey: ["all-subjects-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .order("semester_id")
        .order("code");
      if (error) throw error;
      return (data || []) as Subject[];
    },
  });

  const { data: admins = [] } = useQuery({
    queryKey: ["admin-users-list"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_admins");
      if (error) throw error;
      return (data || []) as { user_id: string; email: string; full_name?: string | null; role: string }[];
    },
    enabled: isSuperAdmin,
  });

  const { data: permissions = [] } = useQuery({
    queryKey: ["admin-subject-permissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_subject_permissions")
        .select("id, user_id, subject_id");
      if (error) throw error;
      return (data || []) as { id: string; user_id: string; subject_id: number }[];
    },
    enabled: isSuperAdmin,
  });

  const teachersBySubject = useMemo(() => {
    const adminMap = new Map<string, { full_name?: string | null; email: string; role: string }>();
    admins.forEach((a) => adminMap.set(a.user_id, a));

    const map = new Map<number, string[]>();
    permissions.forEach((p) => {
      const acc = adminMap.get(p.user_id);
      if (!acc || acc.role !== "admin") return;
      const list = map.get(p.subject_id) || [];
      list.push(acc.full_name?.trim() || acc.email.split("@")[0]);
      map.set(p.subject_id, list);
    });
    return map;
  }, [admins, permissions]);

  const semesterMap = useMemo(() => {
    const map = new Map<number, Semester>();
    semesters.forEach((s) => map.set(s.id, s));
    return map;
  }, [semesters]);

  const visibleSubjects = useMemo(() => {
    const list = allSubjects || [];
    const scoped = isSuperAdmin
      ? list
      : list.filter((s) => assignedSubjectIds.includes(s.id));

    return scoped.filter((sub) => {
      if (filterSemester !== "all" && sub.semester_id.toString() !== filterSemester) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          sub.name.toLowerCase().includes(q) ||
          sub.code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allSubjects, isSuperAdmin, assignedSubjectIds, filterSemester, searchQuery]);

  const invalidateSubjectQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["all-subjects-admin"] });
    queryClient.invalidateQueries({ queryKey: ["subjects"] });
    queryClient.invalidateQueries({ queryKey: ["subject"] });
    queryClient.invalidateQueries({ queryKey: ["resources"] });
    queryClient.invalidateQueries({ queryKey: ["units"] });
    queryClient.invalidateQueries({ queryKey: ["all-resources"] });
    queryClient.invalidateQueries({ queryKey: ["admin-subject-permissions"] });
    clearPublicQueryCache(queryClient);
  };

  const addSubjectMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("subjects").insert({
        semester_id: parseInt(newSemId),
        code: newCode.trim().toUpperCase(),
        name: newName.trim(),
        subject_type: newMode,
        is_lab: newMode === "lab",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Subject Added",
        description: `${newCode.trim().toUpperCase()} (${getSubjectModeLabel(newMode)}) is now live.`,
      });
      setNewCode("");
      setNewName("");
      setNewMode("theory");
      invalidateSubjectQueries();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to add subject",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const updateSubjectModeMutation = useMutation({
    mutationFn: async ({ subjectId, mode }: { subjectId: number; mode: SubjectMode }) => {
      const { error } = await supabase.rpc("update_subject_type", {
        _subject_id: subjectId,
        _subject_type: mode,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      toast({
        title: "Subject Mode Updated",
        description: `Changed to ${getSubjectModeLabel(vars.mode)}.`,
      });
      invalidateSubjectQueries();
    },
    onError: (err: Error) => {
      toast({
        title: "Update Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const editSubjectMutation = useMutation({
    mutationFn: async () => {
      if (!editingSubject) return;
      const { error } = await supabase
        .from("subjects")
        .update({
          semester_id: parseInt(editSemId),
          code: editCode.trim().toUpperCase(),
          name: editName.trim(),
          subject_type: editMode,
          is_lab: editMode === "lab",
        })
        .eq("id", editingSubject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Subject Updated",
        description: "Subject details have been saved.",
      });
      setEditingSubject(null);
      invalidateSubjectQueries();
    },
    onError: (err: Error) => {
      toast({
        title: "Edit Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const deleteSubjectMutation = useMutation({
    mutationFn: async (subject: Subject) => {
      const semOrder = semesterMap.get(subject.semester_id)?.order || 1;
      // 1. Delete all uploaded files in Supabase Storage bucket 'resources' for this subject
      await deleteSubjectStorageFiles(subject.id, semOrder);

      // 2. Delete subject row (cascades resources, units, and admin_subject_permissions)
      const { error } = await supabase.from("subjects").delete().eq("id", subject.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Subject & All Data Deleted",
        description: "The subject, its resources, units, teacher allotments, and stored files were permanently deleted.",
      });
      setDeletingSubject(null);
      invalidateSubjectQueries();
    },
    onError: (err: Error) => {
      toast({
        title: "Delete Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleOpenEdit = (sub: Subject) => {
    setEditingSubject(sub);
    setEditSemId(sub.semester_id.toString());
    setEditCode(sub.code);
    setEditName(sub.name);
    setEditMode(normalizeSubjectMode(sub));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSemId || !newCode.trim() || !newName.trim()) {
      toast({
        title: "Missing Fields",
        description: "Semester, Subject Code, and Subject Name are required.",
        variant: "destructive",
      });
      return;
    }
    addSubjectMutation.mutate();
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{isSuperAdmin ? "Super Admin Curriculum Control" : "Allotted Subject Settings"}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
          {isSuperAdmin ? "Subject Manager" : "My Subjects"}
        </h1>
        <p className="text-muted-foreground font-medium max-w-2xl">
          {isSuperAdmin
            ? "Add, edit, or remove subjects across semesters and switch any subject between Theory, Integrated (Lab + Theory), or Lab Only."
            : "View your allotted subjects and switch whether a subject is Theory, Integrated (Lab + Theory), or Lab Only."}
        </p>
      </div>

      {isSuperAdmin && (
        <Card className="rounded-[32px] border border-border bg-card shadow-sm overflow-hidden">
          <CardHeader
            className="cursor-pointer select-none flex flex-row items-center justify-between space-y-0"
            onClick={() => setIsAddOpen((prev) => !prev)}
          >
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                Add New Subject
              </CardTitle>
              <CardDescription>
                Create a new subject under any semester and choose its type.
              </CardDescription>
            </div>
            <Button type="button" variant="ghost" size="icon" className="rounded-xl shrink-0">
              {isAddOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CardHeader>
          {isAddOpen && (
          <CardContent>
            <form onSubmit={handleAddSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3 space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">Semester</Label>
                <Select value={newSemId} onValueChange={setNewSemId}>
                  <SelectTrigger className="h-12 rounded-2xl">
                    <SelectValue placeholder="Select semester" />
                  </SelectTrigger>
                  <SelectContent>
                    {semesters.map((sem) => (
                      <SelectItem key={sem.id} value={sem.id.toString()}>
                        {sem.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2 space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">Code</Label>
                <Input
                  placeholder="e.g. DSA"
                  className="h-12 rounded-2xl uppercase font-bold"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  required
                />
              </div>

              <div className="md:col-span-4 space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">Subject Name</Label>
                <Input
                  placeholder="e.g. Data Structures & Algorithms"
                  className="h-12 rounded-2xl font-medium"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                />
              </div>

              <div className="md:col-span-3 space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">Mode</Label>
                <Select value={newMode} onValueChange={(v) => setNewMode(v as SubjectMode)}>
                  <SelectTrigger className="h-12 rounded-2xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="theory">Theory</SelectItem>
                    <SelectItem value="integrated">Integrated (Lab + Theory)</SelectItem>
                    <SelectItem value="lab">Lab Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-12 flex justify-end pt-2">
                <Button
                  type="submit"
                  disabled={addSubjectMutation.isPending}
                  className="h-12 px-8 rounded-2xl font-black text-[11px] uppercase tracking-widest gap-2"
                >
                  {addSubjectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Add Subject
                </Button>
              </div>
            </form>
          </CardContent>
          )}
        </Card>
      )}

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by code or subject name..."
            className="pl-11 h-12 rounded-2xl bg-card"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={filterSemester} onValueChange={setFilterSemester}>
          <SelectTrigger className="w-full sm:w-56 h-12 rounded-2xl bg-card font-bold">
            <SelectValue placeholder="All Semesters" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Semesters</SelectItem>
            {semesters.map((sem) => (
              <SelectItem key={sem.id} value={sem.id.toString()}>
                {sem.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Subjects List */}
      <div className="grid gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))
        ) : visibleSubjects.length === 0 ? (
          <div className="text-center py-16 rounded-3xl border border-dashed border-border text-muted-foreground">
            {isSuperAdmin
              ? "No subjects match your filter."
              : "No subjects are allotted to your account yet. Contact a Super Admin."}
          </div>
        ) : (
          visibleSubjects.map((sub) => {
            const mode = normalizeSubjectMode(sub);
            const semName = semesterMap.get(sub.semester_id)?.name || `Semester ${sub.semester_id}`;
            const assignedTeachers = teachersBySubject.get(sub.id) || [];
            return (
              <div
                key={sub.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl border border-border bg-card hover:border-primary/30 transition-all"
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    {mode === "lab" ? (
                      <FlaskConical className="h-5 w-5" />
                    ) : mode === "integrated" ? (
                      <Layers className="h-5 w-5" />
                    ) : (
                      <BookOpen className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="outline" className="font-mono text-[10px] uppercase">
                        {sub.code}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px]">
                        {semName}
                      </Badge>
                      <Badge
                        className={
                          mode === "lab"
                            ? "bg-pink-500/15 text-pink-500 border-pink-500/30 text-[10px]"
                            : mode === "integrated"
                              ? "bg-indigo-500/15 text-indigo-500 border-indigo-500/30 text-[10px]"
                              : "bg-primary/10 text-primary border-primary/20 text-[10px]"
                        }
                        variant="outline"
                      >
                        {getSubjectModeLabel(mode)}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-base truncate">{sub.name}</h3>
                    {isSuperAdmin && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                          <Users className="h-3 w-3" />
                          {assignedTeachers.length > 0 ? "Teachers:" : "No teacher allotted"}
                        </span>
                        {assignedTeachers.map((tName, idx) => (
                          <Badge key={idx} variant="secondary" className="text-[10px] py-0 px-2">
                            {tName}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border">
                    {(["theory", "integrated", "lab"] as SubjectMode[]).map((m) => (
                      <Button
                        key={m}
                        type="button"
                        size="sm"
                        variant={mode === m ? "default" : "ghost"}
                        disabled={updateSubjectModeMutation.isPending}
                        onClick={() => {
                          if (mode !== m) {
                            updateSubjectModeMutation.mutate({ subjectId: sub.id, mode: m });
                          }
                        }}
                        className="h-8 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider"
                      >
                        {getSubjectModeLabel(m)}
                      </Button>
                    ))}
                  </div>

                  {isSuperAdmin && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 rounded-xl"
                        onClick={() => handleOpenEdit(sub)}
                        title="Edit subject"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 rounded-xl text-destructive hover:bg-destructive/10"
                        onClick={() => setDeletingSubject(sub)}
                        title="Delete subject"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Subject Modal (Super Admin) */}
      <Dialog open={!!editingSubject} onOpenChange={(open) => !open && setEditingSubject(null)}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Edit Subject</DialogTitle>
            <DialogDescription>
              Update semester, code, name, or mode for this subject.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Semester</Label>
              <Select value={editSemId} onValueChange={setEditSemId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {semesters.map((sem) => (
                    <SelectItem key={sem.id} value={sem.id.toString()}>
                      {sem.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject Code</Label>
              <Input
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                className="uppercase font-bold"
              />
            </div>
            <div className="space-y-2">
              <Label>Subject Name</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Subject Mode</Label>
              <Select value={editMode} onValueChange={(v) => setEditMode(v as SubjectMode)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="theory">Theory</SelectItem>
                  <SelectItem value="integrated">Integrated (Lab + Theory)</SelectItem>
                  <SelectItem value="lab">Lab Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSubject(null)}>
              Cancel
            </Button>
            <Button
              disabled={editSubjectMutation.isPending || !editCode.trim() || !editName.trim()}
              onClick={() => editSubjectMutation.mutate()}
            >
              {editSubjectMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Subject Confirmation (Super Admin) */}
      <AlertDialog
        open={!!deletingSubject}
        onOpenChange={(open) => !open && setDeletingSubject(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Delete Subject
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-bold text-foreground">
                {deletingSubject?.code} — {deletingSubject?.name}
              </span>
              ? All units, notes, PYQs, and teacher allotments linked to this subject will also be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteSubjectMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteSubjectMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                if (deletingSubject) deleteSubjectMutation.mutate(deletingSubject);
              }}
            >
              {deleteSubjectMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Delete Subject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
