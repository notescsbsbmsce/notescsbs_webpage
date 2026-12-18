import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabaseClient, hasSplitDatabase, supabase } from "@/integrations/supabase/client";
import {
  deleteStorageFileByUrl,
  getSubjectModeLabel,
  isSafeHttpUrl,
  normalizeSubjectMode,
  type ResourceType,
  type Semester,
  type Subject,
  type SubjectMode,
} from "@/lib/admin-utils";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { ResourceCard } from "@/components/admin/ResourceCard";
import { EditResourceModal } from "@/components/admin/EditResourceModal";
import {
  Database,
  FileCheck,
  Layers,
  Link,
  Loader2,
  PlusCircle,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "@/components/icons";

interface Resource {
  id: number;
  title: string;
  file_url: string;
  type: ResourceType;
  unit: string | null;
  year: number | null;
  subject_id: number;
}

interface ResourceWorkspaceProps {
  mode: "upload" | "library";
  semesters: Semester[];
  isSuperAdmin: boolean;
  assignedSubjectIds: number[];
  allottedSubjects?: Subject[];
  selectedSemester: string;
  onSelectSemester: (val: string) => void;
  selectedSubject: string;
  onSelectSubject: (val: string) => void;
}

const ALLOWED_EXTENSIONS = [
  "pdf", "doc", "docx", "ppt", "pptx", "txt", "jpg", "jpeg", "png", "mp4",
  "c", "cpp", "py", "java", "js", "ts", "h",
];
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export function ResourceWorkspace({
  mode,
  semesters,
  isSuperAdmin,
  assignedSubjectIds,
  allottedSubjects = [],
  selectedSemester,
  onSelectSemester,
  selectedSubject,
  onSelectSubject,
}: ResourceWorkspaceProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedUnit, setSelectedUnit] = useState<string>("");
  const [resourceType, setResourceType] = useState<ResourceType>("notes");
  const [title, setTitle] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [year, setYear] = useState<string>("");
  const [uploadMode, setUploadMode] = useState<"link" | "file">("link");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: number; title: string }>({
    open: false,
    id: 0,
    title: "",
  });
  const [editResource, setEditResource] = useState<Resource | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const visibleSemesters = useMemo(() => {
    if (isSuperAdmin) return semesters;
    const allowedSemIds = new Set(allottedSubjects.map((s) => s.semester_id));
    return semesters.filter((sem) => allowedSemIds.has(sem.id));
  }, [semesters, isSuperAdmin, allottedSubjects]);

  const semesterNumber = useMemo(() => {
    if (!selectedSemester) return 1;
    const sem = semesters.find((s) => s.id.toString() === selectedSemester);
    return sem ? sem.order : 1;
  }, [selectedSemester, semesters]);

  const { data: fetchedSubjects, isLoading: isLoadingSubjects } = useQuery({
    queryKey: ["subjects", selectedSemester],
    queryFn: async () => {
      const client = getSupabaseClient(semesterNumber);
      const { data, error } = await client
        .from("subjects")
        .select("*")
        .eq("semester_id", parseInt(selectedSemester))
        .order("code");
      if (error) throw error;
      return (data || []) as Subject[];
    },
    enabled: isSuperAdmin && !!selectedSemester,
    staleTime: 2 * 60 * 1000,
  });

  const visibleSubjects = useMemo(() => {
    if (!selectedSemester) return [];
    if (!isSuperAdmin) {
      return allottedSubjects.filter(
        (s) => s.semester_id.toString() === selectedSemester
      );
    }
    return fetchedSubjects || [];
  }, [isSuperAdmin, selectedSemester, allottedSubjects, fetchedSubjects]);

  const selectedSubjectObj = useMemo(() => {
    if (!selectedSubject) return null;
    return visibleSubjects.find((s) => s.id.toString() === selectedSubject) || null;
  }, [visibleSubjects, selectedSubject]);

  const selectedSubjectMode: SubjectMode = useMemo(
    () => (selectedSubjectObj ? normalizeSubjectMode(selectedSubjectObj) : "theory"),
    [selectedSubjectObj]
  );

  const availableResourceTypes: ResourceType[] = useMemo(() => {
    if (selectedSubjectMode === "lab") {
      return ["lab", "cie1", "cie2", "cie3", "see", "notes", "book"];
    }
    if (selectedSubjectMode === "integrated") {
      return ["notes", "lab", "cie1", "cie2", "cie3", "see", "book"];
    }
    return ["notes", "cie1", "cie2", "cie3", "see", "book"];
  }, [selectedSubjectMode]);

  useEffect(() => {
    if (!selectedSubjectObj) return;
    if (selectedSubjectMode === "lab" && resourceType === "notes") {
      setResourceType("lab");
    } else if (selectedSubjectMode === "theory" && resourceType === "lab") {
      setResourceType("notes");
    }
  }, [selectedSubject, selectedSubjectMode, selectedSubjectObj, resourceType]);

  const { data: resources, isLoading: isLoadingResources } = useQuery({
    queryKey: ["resources", selectedSubject],
    queryFn: async () => {
      const client = getSupabaseClient(semesterNumber);
      const { data, error } = await client
        .from("resources")
        .select("*")
        .eq("subject_id", parseInt(selectedSubject))
        .order("type")
        .order("unit");
      if (error) throw error;
      return (data || []) as Resource[];
    },
    enabled: mode === "library" && !!selectedSubject,
  });

  const updateSubjectModeMutation = useMutation({
    mutationFn: async ({ subjectId, newMode }: { subjectId: number; newMode: SubjectMode }) => {
      const { error } = await supabase.rpc("update_subject_type", {
        _subject_id: subjectId,
        _subject_type: newMode,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      toast({
        title: "Subject Mode Updated",
        description: `Switched to ${getSubjectModeLabel(vars.newMode)}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
      queryClient.invalidateQueries({ queryKey: ["all-subjects-admin"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-allotted-subjects"] });
      queryClient.invalidateQueries({ queryKey: ["subject"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    },
  });

  const uploadFile = async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop()?.toLowerCase();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${selectedSubject}/${fileName}`;
    const client = getSupabaseClient(semesterNumber);
    const { error } = await client.storage.from("resources").upload(filePath, file);
    if (error) throw error;
    const { data: urlData } = client.storage.from("resources").getPublicUrl(filePath);
    return urlData.publicUrl;
  };

  const addResourceMutation = useMutation({
    mutationFn: async (resourcesData: { title: string; fileUrl: string }[]) => {
      const client = getSupabaseClient(semesterNumber);
      const inserted: { id?: number; title: string; fileUrl: string }[] = [];
      for (const res of resourcesData) {
        const payload = {
          subject_id: parseInt(selectedSubject),
          title: res.title.trim(),
          file_url: res.fileUrl,
          type: resourceType,
          unit:
            resourceType === "notes" && selectedUnit && selectedUnit !== "none"
              ? `Unit ${selectedUnit}`
              : null,
          year: year && Number.isFinite(parseInt(year)) ? parseInt(year) : null,
        };
        const { data, error } = await client
          .from("resources")
          .insert(payload)
          .select("id")
          .maybeSingle();
        if (error) throw error;
        inserted.push({ id: data?.id, ...res });
      }
      return inserted;
    },
    onSuccess: (resourcesData) => {
      toast({ title: "Asset Deployed", description: "Students have been notified automatically." });
      const first = resourcesData[0];
      const firstTitle = first?.title || "New Resource";
      const subName = selectedSubjectObj?.name || "Subject";
      const subCode = selectedSubjectObj?.code || "Resource";
      const section =
        resourceType === "notes"
          ? "notes"
          : resourceType === "lab"
            ? "lab"
            : resourceType === "book"
              ? "books"
              : "pyq";
      const pushTitle =
        resourcesData.length > 1
          ? `${subCode}: ${resourcesData.length} New Files Added`
          : `${subCode}: ${firstTitle}`;
      const pushMsg = `${subName} (${resourceType.toUpperCase()}) has been updated on NOTESCSBS.`;
      const targetUrl =
        first?.id && resourcesData.length === 1
          ? `/subject/${selectedSubject}?section=${section}&resource=${first.id}`
          : `/subject/${selectedSubject}?section=${section}`;

      // Mirror notification row if resource was stored on secondary split DB
      if (hasSplitDatabase && semesterNumber >= 4 && selectedSubject) {
        const db = supabase as unknown as {
          from: (t: string) => { insert: (rows: Record<string, unknown>[]) => Promise<unknown> };
        };
        void db.from("notifications").insert([
          {
            title: pushTitle,
            message: pushMsg,
            category: "resource",
            target_url: targetUrl,
            subject_id: parseInt(selectedSubject, 10),
            resource_id: first?.id ?? null,
            sender_name: "New Resource",
            is_auto: true,
          },
        ]);
      }

      // Dispatch Web Push notification in background when VAPID keys are configured
      void supabase.functions.invoke("send-push-notification", {
        body: {
          title: pushTitle,
          message: pushMsg,
          targetUrl,
          category: "resource",
        },
      }).catch(() => undefined);

      setTitle("");
      setFileUrl("");
      setYear("");
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Deployment Failed", description: err.message, variant: "destructive" });
    },
  });

  const updateResourceMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Resource> }) => {
      const client = getSupabaseClient(semesterNumber);
      const { error } = await client.from("resources").update(data).eq("id", id);
      if (error) throw error;
      return { id, data };
    },
    onSuccess: ({ id, data }) => {
      toast({
        title: "Asset Updated",
        description: "The resource metadata has been modified & students notified.",
      });
      const updatedTitle = data.title || editResource?.title || "Resource";
      const updatedType = data.type || editResource?.type || "notes";
      const subName = selectedSubjectObj?.name || "Subject";
      const subCode = selectedSubjectObj?.code || "Resource";
      const section =
        updatedType === "notes"
          ? "notes"
          : updatedType === "lab"
            ? "lab"
            : updatedType === "book"
              ? "books"
              : "pyq";
      const targetUrl = `/subject/${selectedSubject}?section=${section}&resource=${id}`;
      const pushTitle = `Updated · ${subCode}: ${updatedTitle}`;
      const pushMsg = `${subName} (${String(updatedType).toUpperCase()}) was updated on NOTESCSBS.`;

      if (hasSplitDatabase && semesterNumber >= 4 && selectedSubject) {
        const db = supabase as unknown as {
          from: (t: string) => { insert: (rows: Record<string, unknown>[]) => Promise<unknown> };
        };
        void db.from("notifications").insert([
          {
            title: pushTitle,
            message: pushMsg,
            category: "resource",
            target_url: targetUrl,
            subject_id: parseInt(selectedSubject, 10),
            resource_id: id,
            sender_name: "Resource Updated",
            is_auto: true,
          },
        ]);
      }

      void supabase.functions.invoke("send-push-notification", {
        body: {
          title: pushTitle,
          message: pushMsg,
          targetUrl,
          category: "resource",
        },
      }).catch(() => undefined);

      setIsEditOpen(false);
      setEditResource(null);
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      void queryClient.invalidateQueries({ queryKey: ["public-notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (error: Error) => {
      toast({ title: "Update Failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async (id: number) => {
      const target = resources?.find((r) => r.id === id);
      const client = getSupabaseClient(semesterNumber);
      const { error } = await client.from("resources").delete().eq("id", id);
      if (error) throw error;
      if (target?.file_url) {
        await deleteStorageFileByUrl(target.file_url, semesterNumber);
      }
    },
    onSuccess: () => {
      toast({ title: "Asset Purged", description: "The resource has been removed from the registry." });
      setDeleteDialog({ open: false, id: 0, title: "" });
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      clearPublicQueryCache(queryClient);
    },
    onError: (error: Error) => {
      toast({ title: "Purge Failed", description: error.message, variant: "destructive" });
    },
  });

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) {
      toast({ title: "Select Subject", description: "A subject node is required.", variant: "destructive" });
      return;
    }

    const subjectIdNum = parseInt(selectedSubject);
    if (!isSuperAdmin && !assignedSubjectIds.includes(subjectIdNum)) {
      toast({
        title: "Unauthorized",
        description: "You can only upload to your allotted subjects.",
        variant: "destructive",
      });
      return;
    }

    if (uploadMode === "link") {
      if (!title.trim() || !fileUrl.trim()) return;
      if (!isSafeHttpUrl(fileUrl.trim())) {
        toast({
          title: "Invalid URL",
          description: "Resource URL must start with http:// or https://",
          variant: "destructive",
        });
        return;
      }
      addResourceMutation.mutate([{ title: title.trim(), fileUrl: fileUrl.trim() }]);
    } else {
      if (selectedFiles.length === 0) return;
      for (const file of selectedFiles) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (!ALLOWED_EXTENSIONS.includes(ext)) {
          toast({
            title: "Unsupported File Type",
            description: `"${file.name}" (.${ext}) is not allowed.`,
            variant: "destructive",
          });
          return;
        }
        if (file.size > MAX_FILE_SIZE) {
          toast({
            title: "File Too Large",
            description: `"${file.name}" exceeds the 50MB limit.`,
            variant: "destructive",
          });
          return;
        }
      }
      try {
        setIsUploading(true);
        const uploaded = [];
        for (const file of selectedFiles) {
          const url = await uploadFile(file);
          const cleanName = file.name.replace(/\.[^/.]+$/, "") || file.name;
          uploaded.push({ title: cleanName, fileUrl: url });
        }
        addResourceMutation.mutate(uploaded);
      } catch {
        toast({ title: "Upload Failed", variant: "destructive" });
      } finally {
        setIsUploading(false);
      }
    }
  };

  const renderModeBar = () => {
    if (!selectedSubjectObj) return null;
    const currentMode = normalizeSubjectMode(selectedSubjectObj);
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-primary">
            Subject Mode
          </p>
          <p className="text-sm font-bold">
            {selectedSubjectObj.code} · {selectedSubjectObj.name}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border w-fit">
          {(["theory", "integrated", "lab"] as SubjectMode[]).map((m) => (
            <Button
              key={m}
              type="button"
              size="sm"
              variant={currentMode === m ? "default" : "ghost"}
              disabled={updateSubjectModeMutation.isPending}
              onClick={() => {
                if (currentMode !== m) {
                  updateSubjectModeMutation.mutate({
                    subjectId: selectedSubjectObj.id,
                    newMode: m,
                  });
                }
              }}
              className="h-8 px-3 rounded-lg text-[10px] font-black uppercase tracking-wider"
            >
              {getSubjectModeLabel(m)}
            </Button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {mode === "upload" ? (
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Curatorial Workflow</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
              Deploy Resource
            </h1>
            <p className="text-muted-foreground font-medium max-w-xl">
              Upload new notes, question papers, or textbooks for your subjects.
            </p>
          </div>

          {!isSuperAdmin && assignedSubjectIds.length === 0 && (
            <Card className="rounded-3xl border-amber-500/30 bg-amber-500/5 p-6">
              <p className="text-sm font-semibold text-amber-500">
                No subjects are allotted to your teacher account yet. Contact a Super Admin to assign your subjects.
              </p>
            </Card>
          )}

          <div className="grid gap-8 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary ml-1">
                  Academic Semester
                </Label>
                <Select
                  value={selectedSemester}
                  onValueChange={(v) => {
                    onSelectSemester(v);
                    onSelectSubject("");
                    setSelectedUnit("");
                  }}
                >
                  <SelectTrigger className="h-14 rounded-2xl bg-card border-border px-6 font-bold text-sm shadow-sm hover:border-primary/30 transition-all">
                    <SelectValue placeholder="Select Semester Node" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-2xl shadow-xl">
                    {visibleSemesters.map((sem) => (
                      <SelectItem key={sem.id} value={sem.id.toString()} className="rounded-xl my-1">
                        {sem.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-widest text-primary ml-1">
                  Subject Catalog
                </Label>
                <Select
                  value={selectedSubject}
                  onValueChange={(v) => {
                    onSelectSubject(v);
                    setSelectedUnit("");
                  }}
                  disabled={!selectedSemester || (isSuperAdmin && isLoadingSubjects)}
                >
                  <SelectTrigger className="h-14 rounded-2xl bg-card border-border px-6 font-bold text-sm shadow-sm hover:border-primary/30 transition-all">
                    <SelectValue
                      placeholder={
                        isSuperAdmin && isLoadingSubjects ? "Syncing..." : "Select Subject Entry"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-2xl shadow-xl">
                    {visibleSubjects.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()} className="rounded-xl my-1">
                        {sub.code} · {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {renderModeBar()}

            <div className="space-y-4">
              <Label className="text-[10px] font-black uppercase tracking-widest text-primary ml-1">
                Asset Classification
              </Label>
              <div className="flex flex-wrap gap-2">
                {availableResourceTypes.map(
                  (type) => (
                    <Button
                      key={type}
                      type="button"
                      variant={resourceType === type ? "default" : "outline"}
                      className={`h-12 rounded-2xl px-6 text-[10px] font-black uppercase tracking-widest transition-all ${
                        resourceType === type
                          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                          : "bg-card border-border text-muted-foreground hover:border-primary/30"
                      }`}
                      onClick={() => setResourceType(type)}
                    >
                      {type === "notes"
                        ? "Lecture Notes"
                        : type === "lab"
                          ? "Lab Manuals / Programs"
                          : type.toUpperCase()}
                    </Button>
                  )
                )}
              </div>
            </div>

            {resourceType === "notes" && (
              <div className="space-y-4 pt-1">
                <div className="flex items-center justify-between">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-primary ml-1 font-sans">
                    Academic UNIT Selection
                  </Label>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                    Required Target
                  </span>
                </div>
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
                  <Button
                    type="button"
                    variant={selectedUnit === "none" || !selectedUnit ? "default" : "outline"}
                    className={`h-12 sm:h-14 rounded-xl sm:rounded-2xl text-[10px] font-black uppercase transition-all ${
                      selectedUnit === "none" || !selectedUnit
                        ? "bg-primary text-primary-foreground shadow-lg"
                        : "bg-card border-border text-muted-foreground"
                    }`}
                    onClick={() => setSelectedUnit("none")}
                  >
                    General
                  </Button>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <Button
                      key={num}
                      type="button"
                      variant={selectedUnit === num.toString() ? "default" : "outline"}
                      className={`h-12 sm:h-14 rounded-xl sm:rounded-2xl text-[10px] font-black uppercase transition-all ${
                        selectedUnit === num.toString()
                          ? "bg-primary text-primary-foreground shadow-lg scale-105"
                          : "bg-card border-border text-muted-foreground"
                      }`}
                      onClick={() => setSelectedUnit(num.toString())}
                    >
                      UNIT {num}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <Separator className="bg-border" />

            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 p-1.5 bg-muted rounded-2xl sm:rounded-3xl w-full sm:w-fit border border-border/50">
                <Button
                  type="button"
                  variant="ghost"
                  className={`h-12 px-8 rounded-2xl text-[10px] font-black uppercase tracking-widest gap-2 transition-all ${
                    uploadMode === "link"
                      ? "bg-background shadow-sm text-primary"
                      : "text-muted-foreground hover:bg-background/50"
                  }`}
                  onClick={() => setUploadMode("link")}
                >
                  <Link className="h-4 w-4" /> Link Path
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className={`h-12 px-8 rounded-2xl text-[10px] font-black uppercase tracking-widest gap-2 transition-all ${
                    uploadMode === "file"
                      ? "bg-background shadow-sm text-primary"
                      : "text-muted-foreground hover:bg-background/50"
                  }`}
                  onClick={() => setUploadMode("file")}
                >
                  <Upload className="h-4 w-4" /> Core File
                </Button>
              </div>

              <form onSubmit={handleAddResource} className="space-y-6">
                {uploadMode === "link" ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                        Asset Title
                      </Label>
                      <Input
                        placeholder="Unit 1 Detailed Notes..."
                        className="h-14 rounded-2xl bg-card border-border px-6 font-bold"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>
                    <div className="space-y-3">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                        Resource URL
                      </Label>
                      <Input
                        placeholder="https://drive.google.com/..."
                        className="h-14 rounded-2xl bg-card border-border px-6 font-medium text-primary"
                        value={fileUrl}
                        onChange={(e) => setFileUrl(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div
                      className="border border-border bg-card rounded-[32px] p-12 text-center hover:bg-muted/30 transition-all cursor-pointer shadow-sm group border-dashed"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <PlusCircle className="h-10 w-10 text-primary mx-auto mb-4 opacity-40 group-hover:opacity-100 transition-opacity" />
                      <p className="text-xl font-bold tracking-tight">Ingest Local Archive</p>
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-2">
                        Max Size: 50MB
                      </p>
                      <Input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          const files = e.target.files;
                          if (files) setSelectedFiles(Array.from(files));
                        }}
                      />
                    </div>
                    {selectedFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedFiles.map((file, i) => (
                          <Badge
                            key={i}
                            variant="outline"
                            className="h-10 rounded-xl px-4 flex gap-2 border-border bg-card text-xs font-bold py-0"
                          >
                            <span className="max-w-[150px] truncate">{file.name}</span>
                            <Trash2
                              className="h-3 w-3 text-destructive cursor-pointer"
                              onClick={() =>
                                setSelectedFiles((prev) => prev.filter((_, idx) => idx !== i))
                              }
                            />
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 pt-2">
                  <div className="w-full sm:w-40 space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                      Publication Year
                    </Label>
                    <Input
                      type="number"
                      placeholder="2026"
                      className="h-14 rounded-2xl bg-card border-border px-6 font-bold"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                    />
                  </div>
                  <Button
                    type="submit"
                    className="flex-1 h-16 rounded-2xl sm:rounded-[28px] bg-primary text-primary-foreground text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/30 gap-3"
                    disabled={addResourceMutation.isPending || isUploading || !selectedSubject}
                  >
                    {isUploading || addResourceMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <FileCheck className="h-5 w-5" /> Execute Deployment
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
              <Database className="h-3.5 w-3.5" />
              <span>Metadata Repository</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tighter italic font-serif">
              Archive Manager
            </h1>
            <p className="text-muted-foreground font-medium max-w-xl">
              Verify, edit, or delete uploaded resources.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 p-1.5 bg-card border border-border rounded-2xl sm:rounded-[32px] shadow-sm">
            <Select
              value={selectedSemester}
              onValueChange={(v) => {
                onSelectSemester(v);
                onSelectSubject("");
              }}
            >
              <SelectTrigger className="h-14 rounded-[26px] border-none bg-transparent font-bold">
                <SelectValue placeholder="Semester Node" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border rounded-2xl shadow-xl">
                {visibleSemesters.map((sem) => (
                  <SelectItem key={sem.id} value={sem.id.toString()} className="rounded-xl my-1">
                    {sem.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={selectedSubject}
              onValueChange={onSelectSubject}
              disabled={!selectedSemester}
            >
              <SelectTrigger className="h-14 rounded-[26px] border-none bg-transparent font-bold">
                <SelectValue placeholder="Subject entry" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border rounded-2xl shadow-xl">
                {visibleSubjects.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id.toString()} className="rounded-xl my-1">
                    {sub.code} · {sub.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {renderModeBar()}

          {selectedSubject ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <div className="relative flex-1 w-full">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search catalog..."
                    className="pl-14 h-14 rounded-[24px] bg-card border-border font-medium"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="h-14 w-full md:w-56 rounded-[24px] bg-card border-border text-[10px] font-black uppercase tracking-widest">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border rounded-2xl shadow-xl">
                    <SelectItem value="all">ALL CLASSES</SelectItem>
                    <SelectItem value="notes">LECTURE UNITS</SelectItem>
                    <SelectItem value="lab">LAB MANUALS / PROGRAMS</SelectItem>
                    <SelectItem value="cie1">CIE-1 PAPERS</SelectItem>
                    <SelectItem value="cie2">CIE-2 PAPERS</SelectItem>
                    <SelectItem value="cie3">CIE-3 PAPERS</SelectItem>
                    <SelectItem value="see">SEE PAPERS</SelectItem>
                    <SelectItem value="book">ACADEMIC BOOKS</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4">
                {isLoadingResources ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-[28px]" />
                  ))
                ) : (
                  resources
                    ?.filter((r) => filterType === "all" || r.type === filterType)
                    .filter((r) => r.title.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((resource) => (
                      <ResourceCard
                        key={resource.id}
                        id={resource.id}
                        title={resource.title}
                        type={resource.type}
                        unit={resource.unit}
                        year={resource.year}
                        file_url={resource.file_url}
                        onEdit={(r) => {
                          setEditResource(r as Resource);
                          setIsEditOpen(true);
                        }}
                        onDelete={(id, rTitle) =>
                          setDeleteDialog({ open: true, id, title: rTitle })
                        }
                      />
                    ))
                )}
              </div>
            </div>
          ) : (
            <div className="py-32 text-center rounded-[40px] bg-card border border-border flex flex-col items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-muted/20 flex items-center justify-center border border-border mb-6">
                <Layers className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-bold">Select a Subject</h3>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary opacity-60 mt-1">
                Choose a semester and subject to manage resources
              </p>
            </div>
          )}
        </div>
      )}

      <DeleteConfirmDialog
        resourceTitle={deleteDialog.title}
        isOpen={deleteDialog.open}
        isDeleting={deleteResourceMutation.isPending}
        onClose={() => setDeleteDialog({ open: false, id: 0, title: "" })}
        onConfirm={() => deleteResourceMutation.mutate(deleteDialog.id)}
      />
      <EditResourceModal
        resource={editResource}
        isOpen={isEditOpen}
        isUpdating={updateResourceMutation.isPending}
        onClose={() => {
          setIsEditOpen(false);
          setEditResource(null);
        }}
        onSave={(id, data) => updateResourceMutation.mutate({ id, data })}
      />
    </>
  );
}
