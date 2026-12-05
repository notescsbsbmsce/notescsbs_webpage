import { useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getSubjectModeLabel,
  normalizeSubjectMode,
  type AdminRole,
  type Semester,
  type Subject,
} from "@/lib/admin-utils";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

interface AdminAccount {
  user_id: string;
  email: string;
  role: AdminRole;
  created_at: string;
}

interface PermissionRow {
  id: string;
  user_id: string;
  subject_id: number;
}

interface TeacherAdminManagerProps {
  currentUserId: string;
  semesters: Semester[];
}

export function TeacherAdminManager({
  currentUserId,
  semesters,
}: TeacherAdminManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Create teacher/admin form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>("admin");
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([]);

  // Edit allotted subjects modal
  const [editingTeacher, setEditingTeacher] = useState<AdminAccount | null>(null);
  const [editSubjectIds, setEditSubjectIds] = useState<number[]>([]);

  // Change password modal (Super Admin only)
  const [passwordTarget, setPasswordTarget] = useState<AdminAccount | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Remove admin confirm
  const [removingAdmin, setRemovingAdmin] = useState<AdminAccount | null>(null);

  const { data: admins, isLoading: isLoadingAdmins } = useQuery({
    queryKey: ["admin-users-list"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_admins");
      if (error) throw error;
      return (data || []) as AdminAccount[];
    },
  });

  const { data: allSubjects } = useQuery({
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

  const { data: permissions } = useQuery({
    queryKey: ["admin-subject-permissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_subject_permissions")
        .select("id, user_id, subject_id");
      if (error) throw error;
      return (data || []) as PermissionRow[];
    },
  });

  const subjectMap = useMemo(() => {
    const map = new Map<number, Subject>();
    (allSubjects || []).forEach((s) => map.set(s.id, s));
    return map;
  }, [allSubjects]);

  const semesterMap = useMemo(() => {
    const map = new Map<number, Semester>();
    semesters.forEach((s) => map.set(s.id, s));
    return map;
  }, [semesters]);

  const subjectsBySemester = useMemo(() => {
    const grouped = new Map<number, Subject[]>();
    (allSubjects || []).forEach((sub) => {
      const list = grouped.get(sub.semester_id) || [];
      list.push(sub);
      grouped.set(sub.semester_id, list);
    });
    return semesters
      .map((sem) => ({
        semester: sem,
        subjects: grouped.get(sem.id) || [],
      }))
      .filter((entry) => entry.subjects.length > 0);
  }, [allSubjects, semesters]);

  const permissionsByUser = useMemo(() => {
    const map = new Map<string, number[]>();
    (permissions || []).forEach((p) => {
      const list = map.get(p.user_id) || [];
      list.push(p.subject_id);
      map.set(p.user_id, list);
    });
    return map;
  }, [permissions]);

  const invalidateAdminData = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
    queryClient.invalidateQueries({ queryKey: ["admin-subject-permissions"] });
  };

  const toggleSubjectSelection = (
    subjectId: number,
    list: number[],
    setter: (next: number[]) => void
  ) => {
    if (list.includes(subjectId)) {
      setter(list.filter((id) => id !== subjectId));
    } else {
      setter([...list, subjectId]);
    }
  };

  const toggleSemesterSelection = (
    semesterSubjects: Subject[],
    list: number[],
    setter: (next: number[]) => void
  ) => {
    const semIds = semesterSubjects.map((s) => s.id);
    const allSelected = semIds.every((id) => list.includes(id));
    if (allSelected) {
      setter(list.filter((id) => !semIds.includes(id)));
    } else {
      const merged = Array.from(new Set([...list, ...semIds]));
      setter(merged);
    }
  };

  const createTeacherMutation = useMutation({
    mutationFn: async () => {
      const cleanEmail = email.trim().toLowerCase();
      const subjectIdsToAssign = role === "admin" ? selectedSubjectIds : [];

      // 1. Primary: call Edge Function (auto-confirms account & sets password cleanly)
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        "create-admin-user",
        {
          body: {
            action: "create",
            email: cleanEmail,
            password,
            role,
            subjectIds: subjectIdsToAssign,
          },
        }
      );

      if (!fnError && fnData?.success) {
        return { usedFallback: false, needsConfirmation: false };
      }

      // Check if Edge Function returned a real validation/auth error vs not deployed
      let fnMessage = (fnData as { error?: string } | null)?.error || "";
      if (!fnMessage && fnError) {
        try {
          const errBody = await (fnError as { context?: Response }).context?.json?.();
          fnMessage = errBody?.error || fnError.message || "";
        } catch {
          fnMessage = fnError.message || "";
        }
      }

      const isNotDeployed =
        fnMessage.includes("Failed to send a request") ||
        fnMessage.includes("Relay Error") ||
        fnMessage.includes("404") ||
        fnMessage.includes("Requested function was not found");

      if (fnMessage && !isNotDeployed) {
        throw new Error(fnMessage);
      }

      // 2. Fallback if Edge Function isn't deployed yet: non-persisted signUp + RPCs
      const url =
        import.meta.env.VITE_SUPABASE_URL_OLD || import.meta.env.VITE_SUPABASE_URL || "";
      const anonKey =
        import.meta.env.VITE_SUPABASE_KEY_OLD ||
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        "";

      const tempClient = createClient(url, anonKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          storageKey: "sb-temp-signup",
        },
      });

      let needsConfirmation = false;
      const { data: signUpData, error: signUpError } = await tempClient.auth.signUp({
        email: cleanEmail,
        password,
      });

      if (signUpError && !signUpError.message.toLowerCase().includes("already registered")) {
        throw signUpError;
      }

      if (signUpData?.user && !signUpData.session) {
        needsConfirmation = true;
      }

      const { error: assignErr } = await supabase.rpc("assign_role_by_email", {
        _email: cleanEmail,
        _role: role,
      });
      if (assignErr) throw assignErr;

      if (role === "admin") {
        const { data: updatedAdmins, error: listErr } = await supabase.rpc("list_admins");
        if (listErr) throw listErr;
        const created = (updatedAdmins as AdminAccount[] | null)?.find(
          (a) => a.email.toLowerCase() === cleanEmail
        );
        if (created) {
          const { error: permErr } = await supabase.rpc("set_teacher_subjects", {
            _target_user_id: created.user_id,
            _subject_ids: subjectIdsToAssign,
          });
          if (permErr) throw permErr;
        }
      }

      return { usedFallback: true, needsConfirmation };
    },
    onSuccess: (res) => {
      toast({
        title: role === "super_admin" ? "Super Admin Added" : "Teacher Account Ready",
        description: res.needsConfirmation
          ? "Role & subjects saved. Note: Email confirmation is enabled in Supabase — either confirm the user in Auth → Users or deploy the create-admin-user Edge Function."
          : `${email.trim()} can now sign in${
              role === "admin" ? ` with ${selectedSubjectIds.length} allotted subject(s)` : ""
            }.`,
      });
      setEmail("");
      setPassword("");
      setRole("admin");
      setSelectedSubjectIds([]);
      invalidateAdminData();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to Create Admin",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const updateTeacherSubjectsMutation = useMutation({
    mutationFn: async () => {
      if (!editingTeacher) return;
      const { error } = await supabase.rpc("set_teacher_subjects", {
        _target_user_id: editingTeacher.user_id,
        _subject_ids: editSubjectIds,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Subjects Allotted",
        description: `Updated allotted subjects for ${editingTeacher?.email}.`,
      });
      setEditingTeacher(null);
      invalidateAdminData();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to Update Subjects",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const changeRoleMutation = useMutation({
    mutationFn: async ({ targetEmail, newRole }: { targetEmail: string; newRole: AdminRole }) => {
      const { error } = await supabase.rpc("assign_role_by_email", {
        _email: targetEmail,
        _role: newRole,
      });
      if (error) throw error;
    },
    onSuccess: (_data, vars) => {
      toast({
        title: "Role Updated",
        description: `${vars.targetEmail} is now ${
          vars.newRole === "super_admin" ? "Super Admin" : "Teacher Admin"
        }.`,
      });
      invalidateAdminData();
    },
    onError: (err: Error) => {
      toast({
        title: "Role Change Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const removeAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("remove_admin_role", {
        _target_user_id: userId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: "Access Revoked",
        description: "Admin access has been removed.",
      });
      setRemovingAdmin(null);
      invalidateAdminData();
    },
    onError: (err: Error) => {
      toast({
        title: "Failed to Remove Admin",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      if (!passwordTarget) return;
      if (newPassword.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }
      if (newPassword !== confirmPassword) {
        throw new Error("Passwords do not match.");
      }
      const { data, error } = await supabase.functions.invoke("create-admin-user", {
        body: {
          action: "change_password",
          userId: passwordTarget.user_id,
          password: newPassword,
        },
      });
      if (error) {
        let errMsg = error.message;
        try {
          const errBody = await (error as { context?: Response }).context?.json?.();
          if (errBody?.error) errMsg = errBody.error;
        } catch {
          // ignore parse error
        }
        throw new Error(
          errMsg.includes("Failed to send") || errMsg.includes("404") || errMsg.includes("not found")
            ? "Edge Function 'create-admin-user' is not deployed yet. Deploy it with: npx supabase functions deploy create-admin-user"
            : errMsg
        );
      }
      if ((data as { error?: string } | null)?.error) {
        throw new Error((data as { error: string }).error);
      }
    },
    onSuccess: () => {
      toast({
        title: "Password Updated",
        description: `Password changed successfully for ${passwordTarget?.email}.`,
      });
      setPasswordTarget(null);
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (err: Error) => {
      toast({
        title: "Password Change Failed",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      toast({
        title: "Invalid Input",
        description: "Enter a valid email and a password of at least 6 characters.",
        variant: "destructive",
      });
      return;
    }
    createTeacherMutation.mutate();
  };

  const renderSubjectChecklist = (
    selectedIds: number[],
    setter: (next: number[]) => void
  ) => (
    <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
      {subjectsBySemester.map(({ semester, subjects }) => {
        const semSelectedCount = subjects.filter((s) => selectedIds.includes(s.id)).length;
        const allSelected = subjects.length > 0 && semSelectedCount === subjects.length;

        return (
          <div
            key={semester.id}
            className="rounded-2xl border border-border bg-muted/20 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm">{semester.name}</span>
                <Badge variant="secondary" className="text-[10px]">
                  {semSelectedCount}/{subjects.length}
                </Badge>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-[10px] font-black uppercase tracking-wider"
                onClick={() => toggleSemesterSelection(subjects, selectedIds, setter)}
              >
                {allSelected ? "Clear Sem" : "Select All"}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {subjects.map((sub) => {
                const checked = selectedIds.includes(sub.id);
                const mode = normalizeSubjectMode(sub);
                return (
                  <label
                    key={sub.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                      checked
                        ? "border-primary/50 bg-primary/5"
                        : "border-border bg-card hover:border-primary/20"
                    }`}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() =>
                        toggleSubjectSelection(sub.id, selectedIds, setter)
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-primary">
                          {sub.code}
                        </span>
                        <span className="text-[9px] text-muted-foreground uppercase">
                          • {getSubjectModeLabel(mode)}
                        </span>
                      </div>
                      <p className="text-xs font-medium truncate">{sub.name}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
          <Users className="h-3.5 w-3.5" />
          <span>Super Admin Access Control</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
          Teachers & Admins
        </h1>
        <p className="text-muted-foreground font-medium max-w-2xl">
          Create teacher accounts with email & password, allot multiple subjects across multiple semesters, or promote Super Admins.
        </p>
      </div>

      {/* Add Teacher / Admin Card */}
      <Card className="rounded-[32px] border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Add New Teacher or Super Admin
          </CardTitle>
          <CardDescription>
            Teachers only see and manage the subjects you allot below. Super Admins have full access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Email Address
                </Label>
                <Input
                  type="email"
                  placeholder="teacher@bmsce.ac.in"
                  className="h-12 rounded-2xl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Min 6 characters"
                    className="h-12 rounded-2xl pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-12 w-10 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Role Level
                </Label>
                <Select value={role} onValueChange={(v) => setRole(v as AdminRole)}>
                  <SelectTrigger className="h-12 rounded-2xl font-bold">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Teacher (Restricted Admin)</SelectItem>
                    <SelectItem value="super_admin">Super Admin (Full Access)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {role === "admin" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                    Allot Subjects Across Semesters ({selectedSubjectIds.length} selected)
                  </Label>
                  {selectedSubjectIds.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-muted-foreground"
                      onClick={() => setSelectedSubjectIds([])}
                    >
                      Clear All
                    </Button>
                  )}
                </div>
                {renderSubjectChecklist(selectedSubjectIds, setSelectedSubjectIds)}
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={createTeacherMutation.isPending}
                className="h-12 px-8 rounded-2xl font-black text-[11px] uppercase tracking-widest gap-2"
              >
                {createTeacherMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {role === "super_admin" ? "Add Super Admin" : "Create Teacher & Allot Subjects"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Existing Admins List */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Active Admins & Teachers</h2>
        {isLoadingAdmins ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))
        ) : !admins || admins.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-3xl text-muted-foreground">
            No admins found.
          </div>
        ) : (
          <div className="grid gap-4">
            {admins.map((account) => {
              const isSelf = account.user_id === currentUserId;
              const isSuper = account.role === "super_admin";
              const assignedIds = permissionsByUser.get(account.user_id) || [];

              return (
                <div
                  key={account.user_id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl border border-border bg-card"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base truncate">{account.email}</span>
                      {isSelf && (
                        <Badge variant="outline" className="text-[10px]">
                          You
                        </Badge>
                      )}
                      {isSuper ? (
                        <Badge className="bg-amber-500/15 text-amber-500 border-amber-500/30 gap-1 text-[10px]" variant="outline">
                          <Crown className="h-3 w-3" />
                          Super Admin
                        </Badge>
                      ) : (
                        <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 text-[10px]" variant="outline">
                          <Shield className="h-3 w-3" />
                          Teacher Admin
                        </Badge>
                      )}
                    </div>

                    {isSuper ? (
                      <p className="text-xs text-muted-foreground">
                        Full access to all semesters, subjects, admins, notices, and community.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {assignedIds.length === 0 ? (
                          <span className="text-xs text-amber-500 font-medium">
                            No subjects allotted yet
                          </span>
                        ) : (
                          assignedIds.map((subId) => {
                            const sub = subjectMap.get(subId);
                            if (!sub) return null;
                            const sem = semesterMap.get(sub.semester_id);
                            return (
                              <Badge
                                key={subId}
                                variant="secondary"
                                className="text-[10px] font-medium"
                              >
                                {sem ? `Sem ${sem.order}` : `S${sub.semester_id}`} · {sub.code}
                              </Badge>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isSuper && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-xl gap-1.5"
                        onClick={() => {
                          setEditingTeacher(account);
                          setEditSubjectIds(assignedIds);
                        }}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Allot Subjects ({assignedIds.length})
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl gap-1.5"
                      onClick={() => {
                        setPasswordTarget(account);
                        setNewPassword("");
                        setConfirmPassword("");
                        setShowNewPassword(false);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Change Password
                    </Button>

                    {!isSelf && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          disabled={changeRoleMutation.isPending}
                          onClick={() =>
                            changeRoleMutation.mutate({
                              targetEmail: account.email,
                              newRole: isSuper ? "admin" : "super_admin",
                            })
                          }
                        >
                          {isSuper ? "Make Teacher" : "Make Super Admin"}
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9 rounded-xl text-destructive hover:bg-destructive/10"
                          onClick={() => setRemovingAdmin(account)}
                          title="Remove admin access"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Allot Subjects Modal */}
      <Dialog open={!!editingTeacher} onOpenChange={(open) => !open && setEditingTeacher(null)}>
        <DialogContent className="sm:max-w-2xl rounded-3xl">
          <DialogHeader>
            <DialogTitle>Allot Subjects — {editingTeacher?.email}</DialogTitle>
            <DialogDescription>
              Select all subjects across semesters that this teacher is allowed to view and manage.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-primary">
                {editSubjectIds.length} subject(s) selected
              </span>
              {editSubjectIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setEditSubjectIds([])}
                >
                  Clear All
                </Button>
              )}
            </div>
            {renderSubjectChecklist(editSubjectIds, setEditSubjectIds)}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingTeacher(null)}>
              Cancel
            </Button>
            <Button
              disabled={updateTeacherSubjectsMutation.isPending}
              onClick={() => updateTeacherSubjectsMutation.mutate()}
            >
              {updateTeacherSubjectsMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Allotted Subjects
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal (Super Admin Only) */}
      <Dialog
        open={!!passwordTarget}
        onOpenChange={(open) => {
          if (!open) {
            setPasswordTarget(null);
            setNewPassword("");
            setConfirmPassword("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Change Password
            </DialogTitle>
            <DialogDescription>
              Set a new password for <span className="font-semibold text-foreground">{passwordTarget?.email}</span>. Only Super Admins can change passwords.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  className="pr-10"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <Eye className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Confirm Password</Label>
              <Input
                type={showNewPassword ? "text" : "password"}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={changePasswordMutation.isPending || newPassword.length < 6}
              onClick={() => changePasswordMutation.mutate()}
            >
              {changePasswordMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Update Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Admin Confirmation */}
      <AlertDialog
        open={!!removingAdmin}
        onOpenChange={(open) => !open && setRemovingAdmin(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Remove Admin Access
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to revoke admin access for{" "}
              <span className="font-bold text-foreground">{removingAdmin?.email}</span>? They will no longer be able to access the admin portal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeAdminMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={removeAdminMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault();
                if (removingAdmin) removeAdminMutation.mutate(removingAdmin.user_id);
              }}
            >
              {removeAdminMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Revoke Access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
