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
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pencil,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from "@/components/icons";

interface AdminAccount {
  user_id: string;
  email: string;
  full_name?: string | null;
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

  // Search & filter
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminRole>("all");

  // Create teacher/admin form
  const [isAddOpen, setIsAddOpen] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>("admin");
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<number[]>([]);

  // Unified Manage Teacher / Edit Profile + Subjects modal
  const [editingAccount, setEditingAccount] = useState<AdminAccount | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<AdminRole>("admin");
  const [editSubjectIds, setEditSubjectIds] = useState<number[]>([]);

  // Change password modal (Super Admin only)
  const [passwordTarget, setPasswordTarget] = useState<AdminAccount | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Remove admin confirm
  const [removingAdmin, setRemovingAdmin] = useState<AdminAccount | null>(null);

  // Multi-teacher conflict prompt
  const [multiTeacherPrompt, setMultiTeacherPrompt] = useState<{
    subject: Subject;
    existingTeachers: AdminAccount[];
    context: "create" | "edit";
  } | null>(null);
  const [exclusiveSubjectIds, setExclusiveSubjectIds] = useState<number[]>([]);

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

  const subjectOwnersMap = useMemo(() => {
    const adminById = new Map<string, AdminAccount>();
    (admins || []).forEach((a) => adminById.set(a.user_id, a));

    const map = new Map<number, AdminAccount[]>();
    (permissions || []).forEach((p) => {
      const acc = adminById.get(p.user_id);
      if (!acc || acc.role !== "admin") return;
      const list = map.get(p.subject_id) || [];
      list.push(acc);
      map.set(p.subject_id, list);
    });
    return map;
  }, [admins, permissions]);

  const stats = useMemo(() => {
    const list = admins || [];
    const teachers = list.filter((a) => a.role === "admin");
    const superAdmins = list.filter((a) => a.role === "super_admin");
    const unassigned = teachers.filter(
      (t) => (permissionsByUser.get(t.user_id) || []).length === 0
    );
    return {
      totalTeachers: teachers.length,
      totalSuperAdmins: superAdmins.length,
      unassignedTeachers: unassigned.length,
    };
  }, [admins, permissionsByUser]);

  const filteredAdmins = useMemo(() => {
    const list = admins || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((account) => {
      if (roleFilter !== "all" && account.role !== roleFilter) {
        return false;
      }
      if (!q) return true;
      const nameMatch = (account.full_name || "").toLowerCase().includes(q);
      const emailMatch = account.email.toLowerCase().includes(q);
      const assignedIds = permissionsByUser.get(account.user_id) || [];
      const subjectMatch = assignedIds.some((id) => {
        const sub = subjectMap.get(id);
        return (
          sub &&
          (sub.code.toLowerCase().includes(q) || sub.name.toLowerCase().includes(q))
        );
      });
      return nameMatch || emailMatch || subjectMatch;
    });
  }, [admins, roleFilter, searchQuery, permissionsByUser, subjectMap]);

  const invalidateAdminData = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
    queryClient.invalidateQueries({ queryKey: ["admin-subject-permissions"] });
    queryClient.invalidateQueries({ queryKey: ["teacher-allotted-subjects"] });
  };

  const toggleSubjectSelection = (
    sub: Subject,
    list: number[],
    setter: (next: number[]) => void,
    context: "create" | "edit",
    excludeUserId?: string
  ) => {
    if (list.includes(sub.id)) {
      setter(list.filter((id) => id !== sub.id));
      setExclusiveSubjectIds((prev) => prev.filter((id) => id !== sub.id));
      return;
    }

    const existingTeachers = (subjectOwnersMap.get(sub.id) || []).filter(
      (t) => t.user_id !== excludeUserId
    );
    if (existingTeachers.length > 0) {
      setMultiTeacherPrompt({
        subject: sub,
        existingTeachers,
        context,
      });
      return;
    }

    setter([...list, sub.id]);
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
      const cleanName = fullName.trim();
      const subjectIdsToAssign = role === "admin" ? selectedSubjectIds : [];

      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        "create-admin-user",
        {
          body: {
            action: "create",
            email: cleanEmail,
            fullName: cleanName,
            password,
            role,
            subjectIds: subjectIdsToAssign,
          },
        }
      );

      if (!fnError && fnData?.success) {
        if (role === "admin" && exclusiveSubjectIds.length > 0 && fnData.userId) {
          await supabase
            .from("admin_subject_permissions")
            .delete()
            .in("subject_id", exclusiveSubjectIds)
            .neq("user_id", fnData.userId);
        }
        return { usedFallback: false, needsConfirmation: false };
      }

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

      const { data: updatedAdmins, error: listErr } = await supabase.rpc("list_admins");
      if (listErr) throw listErr;
      const created = (updatedAdmins as AdminAccount[] | null)?.find(
        (a) => a.email.toLowerCase() === cleanEmail
      );

      if (created) {
        if (cleanName) {
          await supabase.rpc("update_admin_profile", {
            _target_user_id: created.user_id,
            _full_name: cleanName,
            _role: role,
          });
        }
        if (role === "admin") {
          const { error: permErr } = await supabase.rpc("set_teacher_subjects", {
            _target_user_id: created.user_id,
            _subject_ids: subjectIdsToAssign,
          });
          if (permErr) throw permErr;

          if (exclusiveSubjectIds.length > 0) {
            await supabase
              .from("admin_subject_permissions")
              .delete()
              .in("subject_id", exclusiveSubjectIds)
              .neq("user_id", created.user_id);
          }
        }
      }

      return { usedFallback: true, needsConfirmation };
    },
    onSuccess: (res) => {
      toast({
        title: role === "super_admin" ? "Super Admin Added" : "Teacher Account Ready",
        description: res.needsConfirmation
          ? "Role & subjects saved. Note: Email confirmation is enabled — confirm the user in Auth or deploy the create-admin-user Edge Function."
          : `${fullName.trim() || email.trim()} can now sign in${
              role === "admin" ? ` with ${selectedSubjectIds.length} allotted subject(s)` : ""
            }.`,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("admin");
      setSelectedSubjectIds([]);
      setExclusiveSubjectIds([]);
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

  const saveTeacherChangesMutation = useMutation({
    mutationFn: async () => {
      if (!editingAccount) return;
      const isSelf = editingAccount.user_id === currentUserId;
      const nextRole = isSelf ? editingAccount.role : editRole;

      const { error: profileErr } = await supabase.rpc("update_admin_profile", {
        _target_user_id: editingAccount.user_id,
        _full_name: editName.trim(),
        _role: nextRole,
      });
      if (profileErr) throw profileErr;

      const { error: subjErr } = await supabase.rpc("set_teacher_subjects", {
        _target_user_id: editingAccount.user_id,
        _subject_ids: nextRole === "admin" ? editSubjectIds : [],
      });
      if (subjErr) throw subjErr;

      if (nextRole === "admin" && exclusiveSubjectIds.length > 0) {
        await supabase
          .from("admin_subject_permissions")
          .delete()
          .in("subject_id", exclusiveSubjectIds)
          .neq("user_id", editingAccount.user_id);
      }
    },
    onSuccess: () => {
      toast({
        title: "Teacher Updated",
        description: `Saved profile, role, and subject allotments for ${
          editName.trim() || editingAccount?.email
        }.`,
      });
      setEditingAccount(null);
      setExclusiveSubjectIds([]);
      invalidateAdminData();
    },
    onError: (err: Error) => {
      toast({
        title: "Update Failed",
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
        description: `Password changed successfully for ${
          passwordTarget?.full_name || passwordTarget?.email
        }.`,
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
    if (!fullName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter the teacher or admin's full name.",
        variant: "destructive",
      });
      return;
    }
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

  const openManageModal = (account: AdminAccount) => {
    setEditingAccount(account);
    setEditName(account.full_name || "");
    setEditRole(account.role);
    setEditSubjectIds(permissionsByUser.get(account.user_id) || []);
    setExclusiveSubjectIds([]);
  };

  const renderSubjectChecklist = (
    selectedIds: number[],
    setter: (next: number[]) => void,
    context: "create" | "edit",
    excludeUserId?: string
  ) => (
    <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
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
                const otherTeachers = (subjectOwnersMap.get(sub.id) || []).filter(
                  (t) => t.user_id !== excludeUserId
                );
                const isExclusive = exclusiveSubjectIds.includes(sub.id);

                return (
                  <label
                    key={sub.id}
                    className={`flex items-start gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${
                      checked
                        ? "border-primary/50 bg-primary/5"
                        : otherTeachers.length > 0
                          ? "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50"
                          : "border-border bg-card hover:border-primary/20"
                    }`}
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={checked}
                      onCheckedChange={() =>
                        toggleSubjectSelection(sub, selectedIds, setter, context, excludeUserId)
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-primary">
                          {sub.code}
                        </span>
                        <span className="text-[9px] text-muted-foreground uppercase">
                          • {getSubjectModeLabel(mode)}
                        </span>
                      </div>
                      <p className="text-xs font-medium truncate">{sub.name}</p>
                      {otherTeachers.length > 0 && (
                        <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 truncate mt-0.5">
                          {isExclusive
                            ? "Will reassign exclusively to this teacher"
                            : `Allotted to: ${otherTeachers
                                .map((t) => t.full_name?.trim() || t.email.split("@")[0])
                                .join(", ")}`}
                        </p>
                      )}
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
          <span>Super Admin Teacher Directory</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
          Teachers &amp; Admins
        </h1>
        <p className="text-muted-foreground font-medium max-w-2xl">
          Create teacher accounts with name, email, and password, view all teachers, edit their details, change their allotted subjects across semesters, and reset passwords.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Total Teachers
            </p>
            <p className="text-3xl font-black mt-1">{stats.totalTeachers}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Shield className="h-5 w-5" />
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Super Admins
            </p>
            <p className="text-3xl font-black mt-1">{stats.totalSuperAdmins}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Crown className="h-5 w-5" />
          </div>
        </div>
        <div className="p-5 rounded-2xl border border-border bg-card flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Unassigned Teachers
            </p>
            <p className="text-3xl font-black mt-1">{stats.unassignedTeachers}</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Add Teacher / Admin Card */}
      <Card className="rounded-[32px] border border-border bg-card shadow-sm overflow-hidden">
        <CardHeader
          className="cursor-pointer select-none flex flex-row items-center justify-between space-y-0"
          onClick={() => setIsAddOpen((prev) => !prev)}
        >
          <div>
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Add New Teacher or Super Admin
            </CardTitle>
            <CardDescription>
              Teachers only see and manage the subjects you allot below. Super Admins have full access.
            </CardDescription>
          </div>
          <Button type="button" variant="ghost" size="icon" className="rounded-xl shrink-0">
            {isAddOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </CardHeader>
        {isAddOpen && (
        <CardContent>
          <form onSubmit={handleCreateSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary">
                  Teacher / Admin Name
                </Label>
                <Input
                  type="text"
                  placeholder="Prof. Ramesh Kumar"
                  className="h-12 rounded-2xl"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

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
                    <SelectItem value="admin">Teacher (Subject Admin)</SelectItem>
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
                {renderSubjectChecklist(selectedSubjectIds, setSelectedSubjectIds, "create")}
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
        )}
      </Card>

      {/* Teacher & Admin Directory */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold">
            All Teachers &amp; Admins ({filteredAdmins.length})
          </h2>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name, email, or subject..."
                className="pl-10 h-11 rounded-xl bg-card"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select
              value={roleFilter}
              onValueChange={(v) => setRoleFilter(v as "all" | AdminRole)}
            >
              <SelectTrigger className="sm:w-44 h-11 rounded-xl bg-card font-bold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Teachers Only</SelectItem>
                <SelectItem value="super_admin">Super Admins</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoadingAdmins ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))
        ) : filteredAdmins.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-3xl text-muted-foreground">
            No matching teachers or admins found.
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredAdmins.map((account) => {
              const isSelf = account.user_id === currentUserId;
              const isSuper = account.role === "super_admin";
              const assignedIds = permissionsByUser.get(account.user_id) || [];
              const displayName = account.full_name?.trim() || account.email.split("@")[0];

              return (
                <div
                  key={account.user_id}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-2xl border border-border bg-card hover:border-primary/25 transition-all"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base uppercase shrink-0 border ${
                        isSuper
                          ? "bg-amber-500/10 text-amber-500 border-amber-500/30"
                          : "bg-primary/10 text-primary border-primary/20"
                      }`}
                    >
                      {displayName.charAt(0)}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base truncate">{displayName}</span>
                        {!account.full_name?.trim() && (
                          <span className="text-[10px] text-muted-foreground italic">
                            (Name not set)
                          </span>
                        )}
                        {isSelf && (
                          <Badge variant="outline" className="text-[10px]">
                            You
                          </Badge>
                        )}
                        {isSuper ? (
                          <Badge
                            className="bg-amber-500/15 text-amber-500 border-amber-500/30 gap-1 text-[10px]"
                            variant="outline"
                          >
                            <Crown className="h-3 w-3" />
                            Super Admin
                          </Badge>
                        ) : (
                          <Badge
                            className="bg-primary/10 text-primary border-primary/20 gap-1 text-[10px]"
                            variant="outline"
                          >
                            <Shield className="h-3 w-3" />
                            Teacher Admin
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-muted-foreground font-mono truncate">
                        {account.email}
                      </p>

                      {isSuper ? (
                        <p className="text-xs text-muted-foreground">
                          Full access to all semesters, subjects, teachers, notices, and community.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {assignedIds.length === 0 ? (
                            <span className="text-xs text-amber-500 font-medium">
                              No subjects allotted yet — click Manage to assign subjects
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
                                  {sem ? `Sem ${sem.order}` : `S${sub.semester_id}`} · {sub.code} ({sub.name})
                                </Badge>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-xl gap-1.5 font-semibold"
                      onClick={() => openManageModal(account)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {isSuper ? "Edit Profile" : `Manage (${assignedIds.length} Subjects)`}
                    </Button>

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
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Unified Manage Teacher / Admin Modal (Name + Role + Allotted Subjects) */}
      <Dialog open={!!editingAccount} onOpenChange={(open) => !open && setEditingAccount(null)}>
        <DialogContent className="sm:max-w-2xl rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              Manage {editingAccount?.full_name || editingAccount?.email}
            </DialogTitle>
            <DialogDescription>
              Update display name, role access, and allotted subjects across semesters.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Teacher / Admin Name</Label>
                <Input
                  placeholder="e.g. Prof. Ramesh Kumar"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={editRole}
                  disabled={editingAccount?.user_id === currentUserId}
                  onValueChange={(v) => setEditRole(v as AdminRole)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Teacher (Subject Admin)</SelectItem>
                    <SelectItem value="super_admin">Super Admin (Full Access)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {editRole === "admin" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-primary">
                    Allotted Subjects ({editSubjectIds.length} selected)
                  </Label>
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
                {renderSubjectChecklist(
                  editSubjectIds,
                  setEditSubjectIds,
                  "edit",
                  editingAccount?.user_id
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAccount(null)}>
              Cancel
            </Button>
            <Button
              disabled={saveTeacherChangesMutation.isPending}
              onClick={() => saveTeacherChangesMutation.mutate()}
            >
              {saveTeacherChangesMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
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
              Set a new password for{" "}
              <span className="font-semibold text-foreground">
                {passwordTarget?.full_name || passwordTarget?.email}
              </span>
              . Only Super Admins can change passwords.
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

      {/* Multi-Teacher Subject Assignment Confirmation */}
      <AlertDialog
        open={!!multiTeacherPrompt}
        onOpenChange={(open) => !open && setMultiTeacherPrompt(null)}
      >
        <AlertDialogContent className="sm:max-w-lg rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-amber-500">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              Subject Already Allotted
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2 text-sm">
              <p>
                <strong className="text-foreground">
                  {multiTeacherPrompt?.subject.code} · {multiTeacherPrompt?.subject.name}
                </strong>{" "}
                is already given to{" "}
                <strong className="text-foreground">
                  {multiTeacherPrompt?.existingTeachers
                    .map((t) => t.full_name?.trim() || t.email)
                    .join(", ")}
                </strong>
                .
              </p>
              <p>Do you want multiple teachers to manage this subject?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (!multiTeacherPrompt) return;
                const subId = multiTeacherPrompt.subject.id;
                if (multiTeacherPrompt.context === "create") {
                  setSelectedSubjectIds((prev) =>
                    prev.includes(subId) ? prev : [...prev, subId]
                  );
                } else {
                  setEditSubjectIds((prev) =>
                    prev.includes(subId) ? prev : [...prev, subId]
                  );
                }
                setExclusiveSubjectIds((prev) =>
                  prev.includes(subId) ? prev : [...prev, subId]
                );
                setMultiTeacherPrompt(null);
              }}
            >
              Move to This Teacher Only
            </Button>
            <AlertDialogAction
              onClick={() => {
                if (!multiTeacherPrompt) return;
                const subId = multiTeacherPrompt.subject.id;
                if (multiTeacherPrompt.context === "create") {
                  setSelectedSubjectIds((prev) =>
                    prev.includes(subId) ? prev : [...prev, subId]
                  );
                } else {
                  setEditSubjectIds((prev) =>
                    prev.includes(subId) ? prev : [...prev, subId]
                  );
                }
                setExclusiveSubjectIds((prev) => prev.filter((id) => id !== subId));
                setMultiTeacherPrompt(null);
              }}
            >
              Allow Multiple Teachers
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
              <span className="font-bold text-foreground">
                {removingAdmin?.full_name || removingAdmin?.email}
              </span>
              ? They will no longer be able to access the teacher or admin portal.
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
