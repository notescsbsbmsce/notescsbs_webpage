import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabaseClient, hasSplitDatabase, supabase } from "@/integrations/supabase/client";
import {
  deleteStorageFileByUrl,
  isSafeHttpUrl,
  type ResourceType,
  type Semester,
  type Subject,
} from "@/lib/admin-utils";
import {
  cleanUiDashes,
  fetchPublicSemesterSyllabi,
  type SemesterSyllabusRecord,
} from "@/lib/public-rest";
import { clearPublicQueryCache } from "@/lib/query-cache";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteConfirmDialog } from "@/components/admin/DeleteConfirmDialog";
import { EditResourceModal } from "@/components/admin/EditResourceModal";
import {
  BookOpen,
  ExternalLink,
  FileText,
  Layers,
  Link as LinkIcon,
  Loader2,
  Pencil,
  Trash2,
  Upload,
} from "@/components/icons";

interface SyllabusManagerProps {
  semesters: Semester[];
  isSuperAdmin: boolean;
  allottedSubjects?: Subject[];
  selectedSemester: string;
  onSelectSemester: (val: string) => void;
  selectedSubject: string;
  onSelectSubject: (val: string) => void;
}

interface SubjectSyllabusRow {
  id: number;
  title: string;
  file_url: string;
  type: ResourceType;
  unit: string | null;
  year: number | null;
  subject_id: number;
}

const SYLLABUS_EXTENSIONS = ["pdf", "doc", "docx", "png", "jpg", "jpeg"];
const MAX_SYLLABUS_BYTES = 50 * 1024 * 1024;

export function SyllabusManager({
  semesters,
  isSuperAdmin,
  allottedSubjects = [],
  selectedSemester,
  onSelectSemester,
  selectedSubject,
  onSelectSubject,
}: SyllabusManagerProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Master Semester Syllabus state (Super Admin)
  const [masterSemId, setMasterSemId] = useState<string>(() =>
    semesters[0]?.id ? semesters[0].id.toString() : ""
  );
  const [masterTitle, setMasterTitle] = useState("");
  const [masterScheme, setMasterScheme] = useState("2022 Scheme");
  const [masterUploadMode, setMasterUploadMode] = useState<"link" | "file">("link");
  const [masterUrl, setMasterUrl] = useState("");
  const [masterFile, setMasterFile] = useState<File | null>(null);
  const [editingMasterId, setEditingMasterId] = useState<number | null>(null);
  const masterFileRef = useRef<HTMLInputElement>(null);

  // Course-wise Subject Syllabus state (Super Admin + Teachers)
  const [courseTitle, setCourseTitle] = useState("");
  const [courseYear, setCourseYear] = useState("");
  const [courseUploadMode, setCourseUploadMode] = useState<"link" | "file">("link");
  const [courseUrl, setCourseUrl] = useState("");
  const [courseFile, setCourseFile] = useState<File | null>(null);
  const courseFileRef = useRef<HTMLInputElement>(null);

  const [editCourseRes, setEditCourseRes] = useState<SubjectSyllabusRow | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    kind: "master" | "course";
    id: number;
    title: string;
    fileUrl: string;
  }>({ open: false, kind: "course", id: 0, title: "", fileUrl: "" });

  const visibleSemesters = useMemo(() => {
    if (isSuperAdmin) return semesters;
    const allowed = new Set(allottedSubjects.map((s) => s.semester_id));
    return semesters.filter((s) => allowed.has(s.id));
  }, [semesters, isSuperAdmin, allottedSubjects]);

  const activeSemOrder = useMemo(() => {
    const sem = semesters.find((s) => s.id.toString() === selectedSemester);
    return sem ? sem.order : 1;
  }, [semesters, selectedSemester]);

  const masterSemOrder = useMemo(() => {
    const sem = semesters.find((s) => s.id.toString() === masterSemId);
    return sem ? sem.order : 1;
  }, [semesters, masterSemId]);

  // Fetch Master Semester Syllabi
  const { data: masterSyllabi = [], isLoading: loadingMaster } = useQuery<SemesterSyllabusRecord[]>({
    queryKey: ["semester-syllabi"],
    queryFn: fetchPublicSemesterSyllabi,
    enabled: isSuperAdmin,
  });

  // Fetch subjects for selected semester (Super Admin)
  const { data: fetchedSubjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ["subjects", selectedSemester],
    queryFn: async () => {
      const client = getSupabaseClient(activeSemOrder);
      const { data, error } = await client
        .from("subjects")
        .select("*")
        .eq("semester_id", parseInt(selectedSemester, 10))
        .order("code");
      if (error) throw error;
      return (data || []) as Subject[];
    },
    enabled: isSuperAdmin && !!selectedSemester,
  });

  const visibleSubjects = useMemo(() => {
    if (!selectedSemester) return [];
    if (!isSuperAdmin) {
      return allottedSubjects.filter((s) => s.semester_id.toString() === selectedSemester);
    }
    return fetchedSubjects;
  }, [isSuperAdmin, selectedSemester, allottedSubjects, fetchedSubjects]);

  const selectedSubjectObj = useMemo(
    () => visibleSubjects.find((s) => s.id.toString() === selectedSubject) || null,
    [visibleSubjects, selectedSubject]
  );

  // Fetch course-level syllabi (resources where type = 'syllabus' or legacy 'book' with syllabus title)
  const { data: courseSyllabi = [], isLoading: loadingCourseSyllabi } = useQuery({
    queryKey: ["subject-syllabi", selectedSubject],
    queryFn: async () => {
      const client = getSupabaseClient(activeSemOrder);
      const { data, error } = await client
        .from("resources")
        .select("*")
        .eq("subject_id", parseInt(selectedSubject, 10))
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data || []) as SubjectSyllabusRow[]).filter(
        (r) => r.type === "syllabus" || (r.type === "book" && /syllabus/i.test(r.title))
      );
    },
    enabled: !!selectedSubject,
  });

  const uploadPdfToStorage = async (file: File, folderPrefix: string, semOrder: number) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!SYLLABUS_EXTENSIONS.includes(ext)) {
      throw new Error("Supported formats: PDF, DOC, DOCX, PNG, JPG");
    }
    if (file.size > MAX_SYLLABUS_BYTES) {
      throw new Error("File size exceeds 50MB limit");
    }
    const client = getSupabaseClient(semOrder);
    const path = `${folderPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await client.storage.from("resources").upload(path, file);
    if (error) throw error;
    const { data } = client.storage.from("resources").getPublicUrl(path);
    return data.publicUrl;
  };

  // Master Semester Syllabus Save / Edit
  const saveMasterMutation = useMutation({
    mutationFn: async () => {
      if (!masterSemId) throw new Error("Choose a semester first");
      const cleanTitle = cleanUiDashes(masterTitle.trim());
      if (!cleanTitle) throw new Error("Syllabus title is required");

      let finalUrl = masterUrl.trim();
      if (masterUploadMode === "file") {
        if (!masterFile) throw new Error("Select a PDF file to upload");
        finalUrl = await uploadPdfToStorage(masterFile, `syllabus-sem-${masterSemId}`, masterSemOrder);
      } else if (!isSafeHttpUrl(finalUrl)) {
        throw new Error("Enter a valid https:// file link");
      }

      const payload = {
        semester_id: parseInt(masterSemId, 10),
        title: cleanTitle,
        scheme: cleanUiDashes(masterScheme.trim()) || null,
        file_url: finalUrl,
      };

      if (editingMasterId !== null) {
        const { error } = await supabase
          .from("semester_syllabi")
          .update(payload)
          .eq("id", editingMasterId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("semester_syllabi").insert([payload]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: editingMasterId !== null ? "Semester syllabus updated" : "Semester syllabus published",
      });
      setEditingMasterId(null);
      setMasterTitle("");
      setMasterUrl("");
      setMasterFile(null);
      queryClient.invalidateQueries({ queryKey: ["semester-syllabi"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    },
  });

  // Course-Wise Syllabus Add
  const addCourseSyllabusMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSubject || !selectedSubjectObj) {
        throw new Error("Select a subject first");
      }
      const cleanTitle =
        cleanUiDashes(courseTitle.trim()) || `${selectedSubjectObj.code} Official Syllabus`;
      let finalUrl = courseUrl.trim();

      if (courseUploadMode === "file") {
        if (!courseFile) throw new Error("Choose a syllabus file to upload");
        finalUrl = await uploadPdfToStorage(courseFile, `${selectedSubject}/syllabus`, activeSemOrder);
      } else if (!isSafeHttpUrl(finalUrl)) {
        throw new Error("Enter a valid https:// link");
      }

      const client = getSupabaseClient(activeSemOrder);
      const parsedYear = courseYear ? parseInt(courseYear, 10) : NaN;
      const { error } = await client.from("resources").insert({
        subject_id: parseInt(selectedSubject, 10),
        title: cleanTitle,
        file_url: finalUrl,
        type: "syllabus",
        unit: null,
        year: Number.isFinite(parsedYear) ? parsedYear : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Subject syllabus added" });
      setCourseTitle("");
      setCourseYear("");
      setCourseUrl("");
      setCourseFile(null);
      queryClient.invalidateQueries({ queryKey: ["subject-syllabi", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["subject"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    },
  });

  const updateCourseMutation = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: { title: string; file_url: string; type: ResourceType; unit: string | null; year: number | null };
    }) => {
      const client = getSupabaseClient(activeSemOrder);
      const { error } = await client.from("resources").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Syllabus updated" });
      setEditCourseRes(null);
      queryClient.invalidateQueries({ queryKey: ["subject-syllabi", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["subject"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  const confirmDelete = useMutation({
    mutationFn: async () => {
      if (deleteDialog.kind === "master") {
        const { error } = await supabase
          .from("semester_syllabi")
          .delete()
          .eq("id", deleteDialog.id);
        if (error) throw error;
        await deleteStorageFileByUrl(deleteDialog.fileUrl, masterSemOrder);
      } else {
        const client = getSupabaseClient(activeSemOrder);
        const { error } = await client.from("resources").delete().eq("id", deleteDialog.id);
        if (error) throw error;
        await deleteStorageFileByUrl(deleteDialog.fileUrl, activeSemOrder);
      }
    },
    onSuccess: () => {
      toast({ title: "Syllabus removed" });
      setDeleteDialog({ open: false, kind: "course", id: 0, title: "", fileUrl: "" });
      queryClient.invalidateQueries({ queryKey: ["semester-syllabi"] });
      queryClient.invalidateQueries({ queryKey: ["subject-syllabi", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["resources", selectedSubject] });
      queryClient.invalidateQueries({ queryKey: ["subject"] });
      clearPublicQueryCache(queryClient);
    },
    onError: (err: Error) => {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    },
  });

  const semesterNameMap = useMemo(() => {
    const map = new Map<number, string>();
    semesters.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [semesters]);

  return (
    <div className="max-w-5xl mx-auto space-y-10">
      {isSuperAdmin && hasSplitDatabase() && (
        <Card className="p-4 rounded-xl border border-border bg-card flex items-center gap-3 text-xs text-muted-foreground">
          <Layers className="h-4 w-4 text-primary shrink-0" />
          <span>Split semester storage active: Semester 1-3 vs 4-8 route automatically.</span>
        </Card>
      )}

      {/* Section A: Master Semester Scheme & Syllabus (Super Admin Only) */}
      {isSuperAdmin && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold tracking-tight">Semester Master Syllabi</h2>
              <p className="text-xs text-muted-foreground">
                Publish official semester-wide scheme booklets shown on the Syllabus page.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open("/syllabus", "_blank", "noopener,noreferrer")}
              className="rounded-lg h-9 gap-1.5 w-fit text-xs font-semibold"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Preview Syllabus Page</span>
            </Button>
          </div>

          <Card className="p-6 rounded-xl border border-border bg-card space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Semester</Label>
                <Select value={masterSemId} onValueChange={setMasterSemId}>
                  <SelectTrigger className="h-11 rounded-lg bg-background">
                    <SelectValue placeholder="Choose semester" />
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
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Title</Label>
                <Input
                  value={masterTitle}
                  onChange={(e) => setMasterTitle(e.target.value)}
                  placeholder="e.g. Sem 5 Official CSBS Syllabus"
                  className="h-11 rounded-lg bg-background"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Scheme / Regulation</Label>
                <Input
                  value={masterScheme}
                  onChange={(e) => setMasterScheme(e.target.value)}
                  placeholder="2022 Scheme"
                  className="h-11 rounded-lg bg-background"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={masterUploadMode === "link" ? "default" : "outline"}
                onClick={() => setMasterUploadMode("link")}
                className="rounded-lg h-9 gap-1.5 text-xs"
              >
                <LinkIcon className="h-3.5 w-3.5" />
                <span>External Link</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant={masterUploadMode === "file" ? "default" : "outline"}
                onClick={() => setMasterUploadMode("file")}
                className="rounded-lg h-9 gap-1.5 text-xs"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload PDF</span>
              </Button>
            </div>

            {masterUploadMode === "link" ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Syllabus File URL</Label>
                <Input
                  value={masterUrl}
                  onChange={(e) => setMasterUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="h-11 rounded-lg bg-background"
                />
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <input
                  ref={masterFileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  className="hidden"
                  onChange={(e) => setMasterFile(e.target.files?.[0] || null)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => masterFileRef.current?.click()}
                  className="h-11 rounded-lg gap-2 text-xs font-semibold"
                >
                  <Upload className="h-4 w-4" />
                  <span>{masterFile ? masterFile.name : "Select Syllabus File"}</span>
                </Button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={saveMasterMutation.isPending}
                onClick={() => saveMasterMutation.mutate()}
                className="h-11 rounded-lg px-6 text-xs font-semibold"
              >
                {saveMasterMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editingMasterId !== null ? (
                  "Save Changes"
                ) : (
                  "Publish Semester Syllabus"
                )}
              </Button>
              {editingMasterId !== null && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingMasterId(null);
                    setMasterTitle("");
                    setMasterUrl("");
                  }}
                  className="h-11 rounded-lg px-4 text-xs font-semibold"
                >
                  Cancel Edit
                </Button>
              )}
            </div>
          </Card>

          <div className="space-y-2.5">
            {loadingMaster ? (
              <Skeleton className="h-16 rounded-xl" />
            ) : masterSyllabi.length > 0 ? (
              masterSyllabi.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        {semesterNameMap.get(item.semester_id) || `Semester ${item.semester_id}`}
                      </Badge>
                      {item.scheme && (
                        <Badge variant="outline" className="text-[10px]">
                          {item.scheme}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-semibold truncate">{item.title}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSafeHttpUrl(item.file_url) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          window.open(item.file_url, "_blank", "noopener,noreferrer")
                        }
                        className="h-9 rounded-lg px-3 text-xs gap-1.5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingMasterId(item.id);
                        setMasterSemId(String(item.semester_id));
                        setMasterTitle(item.title);
                        setMasterScheme(item.scheme || "");
                        setMasterUrl(item.file_url);
                        setMasterUploadMode("link");
                      }}
                      title="Edit semester syllabus"
                    >
                      <Pencil className="h-4 w-4 text-primary" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setDeleteDialog({
                          open: true,
                          kind: "master",
                          id: item.id,
                          title: item.title,
                          fileUrl: item.file_url,
                        })
                      }
                      title="Delete semester syllabus"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No semester master syllabi added yet. Use the form above after running the SQL migration.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section B: Subject-Wise Syllabus (Super Admin + Teachers) */}
      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Subject-Wise Course Syllabus</h2>
          <p className="text-xs text-muted-foreground">
            Upload and manage individual subject syllabus documents shown in the app &amp; website Syllabus tab.
          </p>
        </div>

        <Card className="p-6 rounded-xl border border-border bg-card space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Semester</Label>
              <Select
                value={selectedSemester}
                onValueChange={(v) => {
                  onSelectSemester(v);
                  onSelectSubject("");
                }}
              >
                <SelectTrigger className="h-11 rounded-lg bg-background">
                  <SelectValue placeholder="Choose semester" />
                </SelectTrigger>
                <SelectContent>
                  {visibleSemesters.map((sem) => (
                    <SelectItem key={sem.id} value={sem.id.toString()}>
                      {sem.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Subject</Label>
              <Select
                value={selectedSubject}
                onValueChange={onSelectSubject}
                disabled={!selectedSemester || (isSuperAdmin && loadingSubjects)}
              >
                <SelectTrigger className="h-11 rounded-lg bg-background">
                  <SelectValue
                    placeholder={isSuperAdmin && loadingSubjects ? "Loading..." : "Choose subject"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {visibleSubjects.map((sub) => (
                    <SelectItem key={sub.id} value={sub.id.toString()}>
                      {sub.code} · {sub.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label className="text-xs font-semibold">Syllabus Title</Label>
              <Input
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder={
                  selectedSubjectObj
                    ? `${selectedSubjectObj.code} · ${selectedSubjectObj.name} Syllabus`
                    : "Course Syllabus Title"
                }
                className="h-11 rounded-lg bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Scheme Year (Optional)</Label>
              <Input
                type="number"
                value={courseYear}
                onChange={(e) => setCourseYear(e.target.value)}
                placeholder="2025"
                min="2020"
                max="2035"
                className="h-11 rounded-lg bg-background"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={courseUploadMode === "link" ? "default" : "outline"}
              onClick={() => setCourseUploadMode("link")}
              className="rounded-lg h-9 gap-1.5 text-xs"
            >
              <LinkIcon className="h-3.5 w-3.5" />
              <span>External Link</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={courseUploadMode === "file" ? "default" : "outline"}
              onClick={() => setCourseUploadMode("file")}
              className="rounded-lg h-9 gap-1.5 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload File</span>
            </Button>
          </div>

          {courseUploadMode === "link" ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Syllabus URL</Label>
              <Input
                value={courseUrl}
                onChange={(e) => setCourseUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="h-11 rounded-lg bg-background"
              />
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <input
                ref={courseFileRef}
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => setCourseFile(e.target.files?.[0] || null)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => courseFileRef.current?.click()}
                className="h-11 rounded-lg gap-2 text-xs font-semibold"
              >
                <Upload className="h-4 w-4" />
                <span>{courseFile ? courseFile.name : "Select Syllabus PDF"}</span>
              </Button>
            </div>
          )}

          <Button
            type="button"
            disabled={!selectedSubject || addCourseSyllabusMutation.isPending}
            onClick={() => addCourseSyllabusMutation.mutate()}
            className="h-11 rounded-lg px-6 text-xs font-semibold gap-2"
          >
            {addCourseSyllabusMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BookOpen className="h-4 w-4" />
            )}
            <span>Add Course Syllabus</span>
          </Button>
        </Card>

        {selectedSubject && (
          <div className="space-y-2.5">
            {loadingCourseSyllabi ? (
              <Skeleton className="h-16 rounded-xl" />
            ) : courseSyllabi.length > 0 ? (
              courseSyllabi.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-card"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                      <FileText className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.year ? `Scheme ${item.year}` : "Subject syllabus"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSafeHttpUrl(item.file_url) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          window.open(item.file_url, "_blank", "noopener,noreferrer")
                        }
                        className="h-9 rounded-lg px-3 text-xs gap-1.5"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setEditCourseRes(item)}
                      title="Edit course syllabus"
                    >
                      <Pencil className="h-4 w-4 text-primary" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        setDeleteDialog({
                          open: true,
                          kind: "course",
                          id: item.id,
                          title: item.title,
                          fileUrl: item.file_url,
                        })
                      }
                      title="Delete course syllabus"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No subject syllabus uploaded for this subject yet.
              </div>
            )}
          </div>
        )}
      </section>

      <EditResourceModal
        resource={editCourseRes}
        isOpen={Boolean(editCourseRes)}
        isUpdating={updateCourseMutation.isPending}
        onClose={() => setEditCourseRes(null)}
        onSave={(id, data) => updateCourseMutation.mutate({ id, data })}
      />

      <DeleteConfirmDialog
        open={deleteDialog.open}
        title={deleteDialog.title}
        description="This will permanently delete the syllabus entry and any hosted file."
        isDeleting={confirmDelete.isPending}
        onOpenChange={(open) => !open && setDeleteDialog((p) => ({ ...p, open: false }))}
        onConfirm={() => confirmDelete.mutate()}
      />
    </div>
  );
}
