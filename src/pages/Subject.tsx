import { CatalogError } from "./NotFound";
import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { SEOHead, buildBreadcrumbJsonLd } from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import { SUBJECT_SEO } from "@/config/seo-data";
import { buildCourseSchema, buildArticleSchema } from "@/config/seo-schemas";
import { 
  Download, 
  ChevronRight, 
  ChevronLeft,
  Users, 
  X,
  ExternalLink,
  FileBox,
  File as FileIcon,
  FileText,
  Code,
  FlaskConical,
  BookMarked,
  BookOpen,
  CheckCircle2,
  Layers,
  Eye,
  Presentation,
  Share2,
  Pencil
} from "@/components/icons";
import {
  APP_LIBRARY_EVENT,
  isResourceSaved,
  isSubjectSaved,
  recordRecentSubject,
  toggleSavedResource,
  toggleSavedSubject,
} from "@/lib/app-bookmarks";
import {
  APP_PROFILE_EVENT,
  getCompletedResourceIds,
  getStudentProfile,
  getSubjectQuickNote,
  isResourceCompleted,
  recordLastOpenedFile,
  saveSubjectQuickNote,
  toggleResourceCompleted,
} from "@/lib/app-profile";
import { triggerNotificationPromptOnAction } from "@/lib/push-notifications";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { isAppCompanionMode } from "@/lib/app-mode";
const SubjectCompanionView = lazy(() => import("@/components/subject/SubjectCompanionView").then(m => ({ default: m.SubjectCompanionView })));
const UniversalFileViewer = lazy(() => import("@/components/UniversalFileViewer").then(m => ({ default: m.UniversalFileViewer })));
import { fetchPublicSubjectById, getCleanFileExtension, getDriveDownloadUrl, getSubjectModeLabel, isSafeHttpUrl, isSyllabusResource, normalizeSubjectMode } from "@/lib/public-rest";

// Types for Supabase response compatibility
interface Resource {
  id: string;
  title: string;
  file_url: string;
  type: 'notes' | 'lab' | 'cie1' | 'cie2' | 'cie3' | 'see' | 'book' | 'syllabus';
  unit?: string;
  year: string;
  description?: string;
}

interface SubjectData {
  id: number;
  name: string;
  code: string;
  semester_id: number;
  is_lab?: boolean;
  subject_type?: string;
  resources: Resource[];
}

const getFileExtension = (url: string) => {
  const lower = url.toLowerCase();
  if (lower.includes('docs.google.com/presentation')) return 'SLIDES';
  if (lower.includes('docs.google.com/document')) return 'DOCS';
  if (lower.includes('docs.google.com/spreadsheets')) return 'SHEETS';
  if (lower.includes('drive.google.com')) return 'DRIVE';
  const ext = getCleanFileExtension(url).toUpperCase();
  return ext && ext.length <= 5 ? ext : 'FILE';
};

export default function Subject() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const subjectId = id && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : 0;
  const isNativeApp = Capacitor.isNativePlatform();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<"notes" | "lab" | "pyq" | "books" | "syllabus">("notes");
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>("all");
  const [pyqFilter, setPyqFilter] = useState<"all" | "cie1" | "cie2" | "cie3" | "see">("all");
  const [previewFile, setPreviewFile] = useState<{
    id?: string;
    type?: string;
    url: string;
    title: string;
    unit?: string;
  } | null>(null);
  const [subjectSaved, setSubjectSaved] = useState(false);
  const [resourceSaved, setResourceSaved] = useState(false);
  const [fileCompleted, setFileCompleted] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [quickNote, setQuickNote] = useState("");
  const [showQuickNote, setShowQuickNote] = useState(false);
  const initializedSubjectRef = useRef<number | null>(null);
  const openedDeepLinkRef = useRef<string | null>(null);

  const { data: subject, error: catalogError, isLoading } = useQuery({
    queryKey: ["subject", subjectId],
    queryFn: async () => {
      const data = await fetchPublicSubjectById(subjectId) as unknown as SubjectData;
      return data;
    },
    enabled: !!subjectId,
  });

  const seoData = subject ? SUBJECT_SEO[subject.code.toUpperCase()] : undefined;
  const subjectMode = subject
    ? normalizeSubjectMode({ is_lab: !!subject.is_lab, subject_type: subject.subject_type })
    : "theory";

  const resources: Resource[] = subject?.resources || [];

  useEffect(() => {
    if (!subject) return;
    setSubjectSaved(isSubjectSaved(subject.id));
    setQuickNote(getSubjectQuickNote(subject.id));
    recordRecentSubject({
      id: subject.id,
      name: subject.name,
      code: subject.code,
      semesterId: subject.semester_id,
      mode: normalizeSubjectMode({ is_lab: !!subject.is_lab, subject_type: subject.subject_type }),
    });
  }, [subject]);

  useEffect(() => {
    const syncSaved = () => {
      if (subject) {
        setSubjectSaved(isSubjectSaved(subject.id));
        setCompletedCount(getCompletedResourceIds(subject.id).length);
      }
      if (previewFile) {
        const key = previewFile.id || previewFile.url;
        setResourceSaved(isResourceSaved(key));
        if (subject) {
          setFileCompleted(isResourceCompleted(subject.id, key));
        }
      }
    };
    syncSaved();
    window.addEventListener(APP_LIBRARY_EVENT, syncSaved);
    window.addEventListener(APP_PROFILE_EVENT, syncSaved);
    return () => {
      window.removeEventListener(APP_LIBRARY_EVENT, syncSaved);
      window.removeEventListener(APP_PROFILE_EVENT, syncSaved);
    };
  }, [subject, previewFile]);

  useEffect(() => {
    if (!subject || !previewFile) return;
    recordLastOpenedFile({
      id: previewFile.id || previewFile.url,
      url: previewFile.url,
      title: previewFile.title,
      type: previewFile.type || activeSection,
      unit: previewFile.unit,
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
    });
    const timer = window.setTimeout(() => {
      void triggerNotificationPromptOnAction("resource");
    }, 650);
    return () => window.clearTimeout(timer);
  }, [subject, previewFile, activeSection]);

  const sharedUrl = (params: Record<string, string>) => {
    const link = new URL("/subject/" + subjectId, window.location.origin);
    link.search = new URLSearchParams(params).toString();
    return link.href;
  };

  const chooseUnit = (unit: string) => {
    setSelectedUnitFilter(unit);
    const next = new URLSearchParams(searchParams);
    if (unit === "all") next.delete("unit");
    else next.set("unit", unit);
    next.set("section", "notes");
    next.delete("resource");
    setSearchParams(next, { replace: true });
  };
  const handleShareLink = async (title: string, url: string) => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link Copied", description: "Share it directly with your classmates." });
    } catch {
      window.prompt("Copy this link to share it", url);
    }
  };
  const noteResources = resources.filter(r => r.type === 'notes').sort((a, b) => (a.unit || '').localeCompare(b.unit || ''));
  const labResources = resources.filter(r => r.type === 'lab');
  const pyqResources = resources.filter(r => ['cie1', 'cie2', 'cie3', 'see'].includes(r.type));
  const syllabusResources = resources.filter(r => isSyllabusResource(r));
  const textbookResources = resources.filter(r => r.type === 'book' && !isSyllabusResource(r));

  useEffect(() => {
    if (!subject) return;
    const sectionParam = searchParams.get("section");
    const resourceParam = searchParams.get("resource");

    if (initializedSubjectRef.current !== subject.id) {
      initializedSubjectRef.current = subject.id;
      if (
        sectionParam === "notes" ||
        sectionParam === "lab" ||
        sectionParam === "pyq" ||
        sectionParam === "books" ||
        sectionParam === "syllabus"
      ) {
        setActiveSection(sectionParam);
      } else {
        const mode = normalizeSubjectMode({
          is_lab: !!subject.is_lab,
          subject_type: subject.subject_type,
        });
        const subRes = subject.resources || [];
        const hasLab = subRes.some((r) => r.type === "lab");
        const hasNotes = subRes.some((r) => r.type === "notes");
        const hasPyqs = subRes.some((r) => ["cie1", "cie2", "cie3", "see"].includes(r.type));
        const focus = getStudentProfile().studyFocus;

        if (focus === "exam" && hasPyqs) {
          setActiveSection("pyq");
        } else if (focus === "lab" && (mode === "lab" || hasLab)) {
          setActiveSection("lab");
        } else if (mode === "lab") {
          setActiveSection(hasLab || !hasNotes ? "lab" : "notes");
        } else {
          setActiveSection("notes");
        }
      }
    }

    const requestedUnit = searchParams.get("unit");
    if (!isAppCompanionMode() && requestedUnit && !resourceParam) {
      const unit = requestedUnit.replace(/^unit\s*/i, "").trim();
      if (/^[1-5]$/.test(unit) || subject.resources?.some(r => r.type === "notes" && (r.unit || "General").replace(/^unit\s*/i,"").trim() === unit)) {
        setActiveSection("notes");
        setSelectedUnitFilter(unit);
        requestAnimationFrame(() => document.getElementById("unit-list")?.scrollIntoView({block:"start"}));
      }
    }
    if (!resourceParam) openedDeepLinkRef.current = null;
    if (resourceParam && openedDeepLinkRef.current !== `${subject.id}:${resourceParam}`) {
      const targetRes = (subject.resources || []).find(
        (r) => String(r.id) === resourceParam || r.file_url === resourceParam
      );
      if (targetRes) {
        openedDeepLinkRef.current = `${subject.id}:${resourceParam}`;
        const sectionForRes =
          isSyllabusResource(targetRes)
            ? "syllabus"
            : targetRes.type === "notes"
              ? "notes"
              : targetRes.type === "lab"
                ? "lab"
                : targetRes.type === "book"
                  ? "books"
                  : "pyq";
        setActiveSection(sectionForRes);
        if (targetRes.type === "notes" && targetRes.unit) {
          const uNum = targetRes.unit.replace("Unit ", "").trim();
          if (/^[1-5]$/.test(uNum)) {
            setSelectedUnitFilter(uNum);
          }
        }
        setPreviewFile({
          id: targetRes.id,
          type: targetRes.type,
          url: targetRes.file_url,
          title: targetRes.title,
          unit: targetRes.unit,
        });

        // Clean URL query after opening so closing the dialog doesn't re-open it
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("resource");
        setSearchParams(nextParams, { replace: true });
      }
    }
  }, [subject, searchParams, setSearchParams]);

  // Grouping PYQs by exam cycle (Year + Session)
  const groupPYQs = () => {
    const groups: Record<string, Resource[]> = {};
    pyqResources.forEach(res => {
      if (pyqFilter !== "all" && res.type !== pyqFilter) return;
      const year = res.year || 'Unknown';
      const key = `${res.type}_${year}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(res);
    });
    return groups;
  };

  // Grouping Books by Title
  const groupBooks = () => {
    const groups: Record<string, Resource[]> = {};
    textbookResources.forEach(res => {
      const baseTitle = res.title.split(' - ')[0].split(' (Part')[0].trim();
      if (!groups[baseTitle]) groups[baseTitle] = [];
      groups[baseTitle].push(res);
    });
    return Object.entries(groups);
  };

  // Grouping Notes by Unit
  const groupNotes = () => {
    const groups: Record<string, Resource[]> = {
      'Unit 1': [],
      'Unit 2': [],
      'Unit 3': [],
      'Unit 4': [],
      'Unit 5': []
    };
    noteResources.forEach(res => {
      const label = res.unit?.trim() || "General";
      const unit = /^(?:unit\s*)?[1-5]$/i.test(label) ? "Unit " + label.slice(-1) : label;
      if (!groups[unit]) groups[unit] = [];
      groups[unit].push(res);
    });
    // Remove empty 'General' if no content, but keep Units 1-5
    const result = Object.entries(groups);
    if (groups['General'] && groups['General'].length === 0) {
      return result.filter(([u]) => u !== 'General').sort((a, b) => a[0].localeCompare(b[0]));
    }
    return result.sort((a, b) => a[0].localeCompare(b[0]));
  };

  const formatTitle = (title: string) => {
    // Only strip the technical subject prefix if it exists, but keep the user's chosen name
    return title.replace(`Subject_${subjectId}_`, '').replace(/\.pdf$/i, '').replace(/\.pptx?$/i, '');
  };

  if (catalogError) return <CatalogError error={catalogError} />;
  if (!isLoading && !subject) return <CatalogError />;

  if (isAppCompanionMode()) {
    return <SubjectCompanionView subject={subject} isLoading={isLoading} />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans selection:bg-primary/20 selection:text-primary transition-colors duration-300">
      <SEOHead
        title={subject ? `${subject.name} (${subject.code}) - Notes, PYQs & Books | BMSCE CSBS` : "Subject - NOTESCSBS"}
        description={subject ? `Download ${subject.name} lecture notes, previous year CIE/SEE question papers, and textbooks for Semester ${subject.semester_id} CSBS at BMSCE.` : "CSBS subject resources at BMSCE."}
        canonicalPath={`/subject/${id}`}
        keywords={subject ? `${subject.name.toLowerCase()} notes, ${subject.code} notes, bmsce ${subject.name.toLowerCase()}, vtu ${subject.name.toLowerCase()} pyq, ${subject.name.toLowerCase()} study material` : undefined}
        jsonLd={subject ? [
          buildBreadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: `Semester ${subject.semester_id}`, path: `/semester/${subject.semester_id}` },
            { name: subject.name, path: `/subject/${id}` }
          ]),
          buildCourseSchema({
            name: subject.name,
            code: subject.code,
            description: seoData?.description || `Centralized lecture notes, CIE & SEE question papers, and textbook references for ${subject.name} in the CSBS programme at BMSCE.`,
            semester: subject.semester_id,
            topics: seoData?.topics,
          }),
          buildArticleSchema({
            title: `${subject.name} (${subject.code}) notes, PYQs & books`,
            description: seoData?.description || `Download ${subject.name} lecture notes, previous year question papers, and textbooks for Semester ${subject.semester_id} CSBS at BMSCE.`,
            path: `/subject/${id}`,
            section: `Semester ${subject.semester_id}`,
            keywords: seoData?.keywords,
          })
        ] : undefined}
      />
      <Header />
      
      <main className="flex-1 container mx-auto px-4 sm:px-6 py-8 sm:py-12 max-w-7xl animate-fade-in">
        {/* Navigation Breadcrumb & Back Button */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-5 mb-6 sm:mb-10">
          <Button 
            variant="outline" 
            size="sm" 
            className="rounded-xl h-9 px-3.5 group bg-muted/20 border-border hover:bg-primary/10 transition-all font-bold gap-1.5 shrink-0"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back</span>
          </Button>

          <nav aria-label="Breadcrumb" className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground whitespace-nowrap">
            <span className="whitespace-nowrap">Curriculum</span>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="whitespace-nowrap">Sem {subject?.semester_id || ""}</span>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="text-foreground font-black truncate max-w-[160px] sm:max-w-xs">{subject?.code || "Subject"}</span>
          </nav>
        </div>

        {isLoading ? (
          <div className="space-y-12">
            <Skeleton className="h-32 w-full rounded-[40px] bg-white/5" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 rounded-2xl bg-white/5" />)}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-64 rounded-[40px] bg-white/5" />)}
            </div>
          </div>
        ) : !subject ? (
          <div className="py-24 text-center rounded-[40px] border border-dashed border-border bg-card/40 space-y-4">
            <h1 className="text-2xl font-black">Subject Not Found</h1>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              This subject may have been removed or the link is no longer valid.
            </p>
            <Button onClick={() => navigate("/")} className="rounded-xl">
              Return Home
            </Button>
          </div>
        ) : (
          <div className="space-y-16">
            {/* Subject Hero */}
            <header className="relative p-6 sm:p-12 rounded-2xl sm:rounded-[50px] bg-card border border-border overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-[100px] pointer-events-none"></div>
              <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-accent/5 rounded-full blur-[80px] pointer-events-none"></div>
              
              <div className="relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 text-[11px] font-black uppercase tracking-widest text-primary shadow-sm border border-primary/20">
                      {subject?.code || 'CSBS-CORE'}
                    </span>
                    {subjectMode !== "theory" && (
                      <span
                        className={`inline-block px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest shadow-sm border ${
                          subjectMode === "lab"
                            ? "bg-pink-500/10 text-pink-500 border-pink-500/20"
                            : "bg-indigo-500/10 text-indigo-500 border-indigo-500/20"
                        }`}
                      >
                        {getSubjectModeLabel(subjectMode)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {resources.length > 0 && completedCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[11px] font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {completedCount}/{resources.length} studied
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label="Share subject"
                      onClick={() =>
                        void handleShareLink(
                          `${subject.name} (${subject.code}) · NOTESCSBS`,
                          `${window.location.origin}/subject/${subject.id}`
                        )
                      }
                      className="rounded-xl h-9 w-9 shrink-0"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant={subjectSaved ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        const saved = toggleSavedSubject({
                          id: subject.id,
                          name: subject.name,
                          code: subject.code,
                          semesterId: subject.semester_id,
                          mode: subjectMode,
                        });
                        setSubjectSaved(saved);
                        toast({
                          title: saved ? "Subject Saved" : "Removed from Saved",
                          description: saved
                            ? "Pinned to your Saved Library for quick access."
                            : "Removed from your Saved Library.",
                        });
                      }}
                      className="rounded-xl h-9 px-3.5 text-xs font-bold gap-1.5"
                    >
                      <BookMarked className="h-3.5 w-3.5" />
                      <span>{subjectSaved ? "Saved" : "Save"}</span>
                    </Button>
                  </div>
                </div>
                <h1 className="text-3xl sm:text-5xl md:text-8xl font-black mb-6 sm:mb-8 tracking-tighter italic font-serif text-foreground leading-[0.9]">
                  {subject?.name}
                </h1>
                <p className="text-lg text-muted-foreground max-w-3xl leading-relaxed font-medium">
                  {subjectMode === "lab"
                    ? `Centralized lab manuals, experimental procedures, and viva preparation resources for ${subject?.name}.`
                    : subjectMode === "integrated"
                      ? `Unified access to both theory units, PYQs, textbooks, and practical lab manuals & programs for ${subject?.name}.`
                      : `Centralized access to all academic modules, verified question papers, and textbook references for ${subject?.name}.`}
                </p>

                {/* Private Local Quick Note Scratchpad */}
                <div className="mt-6 pt-5 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setShowQuickNote((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs font-bold text-primary hover:underline"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>
                      {showQuickNote
                        ? "Hide Private Note"
                        : quickNote.trim()
                          ? "View / Edit My Quick Note"
                          : "Add Private Study Note (Saved on Device)"}
                    </span>
                  </button>
                  {showQuickNote && (
                    <div className="mt-3 max-w-2xl space-y-2">
                      <textarea
                        value={quickNote}
                        onChange={(e) => setQuickNote(e.target.value)}
                        onBlur={() => saveSubjectQuickNote(subject.id, quickNote)}
                        placeholder="e.g. Module 3 numericals are 10M sure questions, check CIE-2 2024 Q4..."
                        rows={3}
                        className="w-full rounded-2xl border border-border bg-background/80 p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">
                          Stored privately on your phone, no login needed.
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            saveSubjectQuickNote(subject.id, quickNote);
                            toast({ title: "Quick Note Saved Locally" });
                          }}
                          className="h-8 rounded-xl px-4 text-xs font-bold"
                        >
                          Save Note
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </header>

            {/* Filter Buttons Section (Enhanced & Larger) */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center sm:justify-start gap-2 sm:gap-4 mb-2">
              {(subjectMode !== "lab" || noteResources.length > 0) && (
                <Button 
                  variant={activeSection === "notes" ? "default" : "outline"} 
                  className={`rounded-xl sm:rounded-2xl h-12 sm:h-14 px-4 sm:px-10 font-black uppercase tracking-widest text-[10px] sm:text-[12px] transition-all duration-300 ${activeSection === "notes" ? 'shadow-xl shadow-primary/30 scale-105' : 'hover:bg-muted font-bold'}`}
                  onClick={() => setActiveSection("notes")}
                >
                  <FileText className="h-4 sm:h-5 w-4 sm:w-5 mr-2 sm:mr-3" />
                  Lecture Notes
                </Button>
              )}
              {(subjectMode === "integrated" || subjectMode === "lab" || labResources.length > 0) && (
                <Button 
                  variant={activeSection === "lab" ? "default" : "outline"} 
                  className={`rounded-xl sm:rounded-2xl h-12 sm:h-14 px-4 sm:px-10 font-black uppercase tracking-widest text-[10px] sm:text-[12px] transition-all duration-300 ${activeSection === "lab" ? 'shadow-xl shadow-primary/30 scale-105' : 'hover:bg-muted font-bold'}`}
                  onClick={() => setActiveSection("lab")}
                >
                  <FlaskConical className="h-4 sm:h-5 w-4 sm:w-5 mr-2 sm:mr-3" />
                  Lab Manuals & Programs ({labResources.length})
                </Button>
              )}
              <Button 
                variant={activeSection === "pyq" ? "default" : "outline"} 
                className={`rounded-xl sm:rounded-2xl h-12 sm:h-14 px-4 sm:px-10 font-black uppercase tracking-widest text-[10px] sm:text-[12px] transition-all duration-300 ${activeSection === "pyq" ? 'shadow-xl shadow-primary/30 scale-105' : 'hover:bg-muted font-bold'}`}
                onClick={() => setActiveSection("pyq")}
              >
                <Code className="h-4 sm:h-5 w-4 sm:w-5 mr-2 sm:mr-3" />
                PYQs (Papers)
              </Button>
              <Button 
                variant={activeSection === "syllabus" ? "default" : "outline"} 
                className={`rounded-xl sm:rounded-2xl h-12 sm:h-14 px-4 sm:px-10 font-black uppercase tracking-widest text-[10px] sm:text-[12px] transition-all duration-300 ${activeSection === "syllabus" ? 'shadow-xl shadow-primary/30 scale-105' : 'hover:bg-muted font-bold'}`}
                onClick={() => setActiveSection("syllabus")}
              >
                <FileText className="h-4 sm:h-5 w-4 sm:w-5 mr-2 sm:mr-3" />
                Syllabus ({syllabusResources.length})
              </Button>
              <Button 
                variant={activeSection === "books" ? "default" : "outline"} 
                className={`rounded-xl sm:rounded-2xl h-12 sm:h-14 px-4 sm:px-10 font-black uppercase tracking-widest text-[10px] sm:text-[12px] transition-all duration-300 ${activeSection === "books" ? 'shadow-xl shadow-primary/30 scale-105' : 'hover:bg-muted font-bold'}`}
                onClick={() => setActiveSection("books")}
              >
                <BookOpen className="h-4 sm:h-5 w-4 sm:w-5 mr-2 sm:mr-3" />
                Books & Question Bank
              </Button>
            </div>

            {/* Content Area */}
            <div className="min-h-[400px]">
              {activeSection === "notes" && (
                <section id="unit-list" className="scroll-mt-6 animate-fade-in space-y-12">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8 mb-8 sm:mb-12">
                    <div className="space-y-3 sm:space-y-4">
                      <h2 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tighter uppercase font-sans text-foreground">Curriculum Units</h2>
                      <p className="text-muted-foreground font-medium opacity-60 max-w-xl">Choose a unit to read its notes or share the unit with a classmate.</p>
                    </div>
                    
                    {/* UNIT QUICK NAV BAR */}
                    <div className="flex flex-wrap gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl bg-muted/20 border border-border/50">
                      <Button 
                        variant={!selectedUnitFilter || selectedUnitFilter === "all" ? "default" : "ghost"}
                        className={`h-10 sm:h-12 px-3 sm:px-6 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${(!selectedUnitFilter || selectedUnitFilter === "all") ? 'shadow-xl shadow-primary/20' : 'opacity-50 hover:opacity-100 hover:bg-primary/5'}`}
                        onClick={() => chooseUnit("all")}
                      >
                        All Units
                      </Button>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <Button 
                          key={num}
                          variant={selectedUnitFilter === num.toString() ? "default" : "ghost"}
                          className={`h-10 sm:h-12 px-3 sm:px-6 rounded-xl sm:rounded-2xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all ${selectedUnitFilter === num.toString() ? 'shadow-xl shadow-primary/20 scale-105' : 'opacity-50 hover:opacity-100 hover:bg-primary/5'}`}
                          onClick={() => chooseUnit(num.toString())}
                        >
                          UNIT {num}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
                    {groupNotes().filter(([unit]) => !selectedUnitFilter || selectedUnitFilter === "all" || unit.replace(/^unit\s*/i,"").trim() === selectedUnitFilter).length > 0 ? 
                     groupNotes()
                      .filter(([unit]) => !selectedUnitFilter || selectedUnitFilter === "all" || unit.replace(/^unit\s*/i,"").trim() === selectedUnitFilter)
                      .map(([unit, group]) => (
                      <div key={unit} data-unit={unit} className="group p-6 sm:p-8 rounded-2xl sm:rounded-[40px] bg-card border border-border hover:border-primary/40 hover:shadow-2xl transition-all relative overflow-hidden flex flex-col justify-between animate-in zoom-in-95 duration-500">
                        <div className="mb-8">
                          <div className="w-16 h-16 rounded-[24px] bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-xl shadow-primary/5 border border-primary/20 mb-8">
                            <Layers className="h-8 w-8" />
                          </div>
                          <button type="button" className="absolute top-6 right-5 inline-flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold hover:text-primary" aria-label={"Share " + unit}
                            onClick={() => void handleShareLink(subject.name + " / " + unit, sharedUrl({section:"notes",unit:unit.replace(/^unit\s*/i,"").trim()}))}>
                            <Share2 size={16}/> Share unit
                          </button>
                          <h3 className="text-3xl font-black text-foreground mb-4 tracking-[-0.04em] uppercase font-sans">UNIT {unit.replace('Unit ', '')}</h3>
                          <p className="text-[13px] text-muted-foreground/80 leading-relaxed font-medium">Share this unit to send classmates the full list of files.</p>
                        </div>
                        
                        <div className="space-y-4 shadow-sm p-2 rounded-3xl bg-muted/20">
                          <div className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] px-4 pt-2">Available Resources ({group.length})</div>
                          <div className="space-y-1">
                            {group.length > 0 ? group.map((res) => (
                              <button 
                                key={res.id}
                                className="w-full flex items-center justify-between p-4 rounded-[18px] bg-card hover:bg-primary/5 text-xs font-black text-foreground hover:text-primary transition-all border border-transparent hover:border-primary/10 group/item shadow-sm hover:translate-x-1"
                                onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title, unit: res.unit })}
                              >
                                <span className="truncate pr-4 tracking-tight opacity-70 group-hover/item:opacity-100">{formatTitle(res.title)}</span>
                                <span className="study-open">Open <Eye size={16}/></span>
                              </button>
                            )) : (
                              <div className="p-8 rounded-[24px] bg-muted/10 border border-dashed border-border/60 flex flex-col items-center justify-center text-center gap-3 opacity-40">
                                <FileBox className="h-6 w-6" />
                                <span className="text-[9px] font-black uppercase tracking-widest">No resources uploaded</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="col-span-full py-20 text-center border border-dashed border-border rounded-[40px] bg-white/[0.01]">
                        <p className="text-muted-foreground font-medium">Lecture notes have not been uploaded for this subject yet.</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeSection === "lab" && (
                <section className="animate-fade-in space-y-8">
                  <div className="space-y-2 border-b border-border pb-4">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-foreground">
                      Lab Manuals & Practical Programs
                    </h2>
                    <p className="text-sm text-muted-foreground font-medium">
                      Verified lab sheets, experiment code, and viva preparation files for {subject?.name}.
                    </p>
                  </div>

                  {labResources.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                      {labResources.map((res) => (
                        <button
                          key={res.id}
                          onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title, unit: res.unit })}
                          className="group text-left p-6 rounded-2xl sm:rounded-3xl bg-card border border-border hover:border-pink-500/40 hover:shadow-xl transition-all flex flex-col justify-between gap-6"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 text-pink-500 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                              <FlaskConical className="h-6 w-6" />
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-muted text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                              {getFileExtension(res.file_url)}
                            </span>
                          </div>
                          <div>
                            <h3 className="font-bold text-base sm:text-lg text-foreground group-hover:text-pink-500 transition-colors leading-snug">
                              {formatTitle(res.title)}
                            </h3>
                            <p className="study-open mt-3">
                              <Eye className="h-3.5 w-3.5" />
                              Open file
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="py-20 text-center border border-dashed border-border rounded-[40px] bg-white/[0.01]">
                      <FlaskConical className="h-10 w-10 text-pink-500/40 mx-auto mb-4" />
                      <p className="text-muted-foreground font-medium">
                        Lab manuals and practical programs are being curated for this subject.
                      </p>
                    </div>
                  )}
                </section>
              )}

              {activeSection === "pyq" && (
                <section className="animate-fade-in space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-4">
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-foreground">Examination Papers</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { key: "all", label: "All Papers" },
                          { key: "cie1", label: "CIE 1" },
                          { key: "cie2", label: "CIE 2" },
                          { key: "cie3", label: "CIE 3" },
                          { key: "see", label: "SEE" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setPyqFilter(tab.key)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                            pyqFilter === tab.key
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card text-muted-foreground border-border hover:text-foreground"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Mobile: Card layout, Desktop: Table layout */}
                  <div className="hidden md:block rounded-[40px] bg-card border border-border overflow-hidden shadow-xl">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-muted text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">
                          <th className="py-6 px-8 border-b border-border/50">Academic Cycle</th>
                          <th className="py-6 px-8 border-b border-border/50 text-center">Batch Code</th>
                          <th className="py-6 px-8 border-b border-border/50 text-right">Resource Selection</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.keys(groupPYQs()).length > 0 ? Object.entries(groupPYQs()).map(([cycle, group]) => {
                          const [type, year] = cycle.split('_');
                          return (
                            <tr key={cycle} className="group border-b border-border/40 hover:bg-muted/10 transition-all">
                              <td className="py-10 px-8">
                                <div className="flex flex-col gap-2">
                                  <div className="flex items-center gap-4">
                                    <div className="w-16 h-16 rounded-[24px] bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-all duration-500 shadow-xl shadow-primary/10 border border-primary/20">
                                      <FileText className="h-8 w-8" />
                                    </div>
                                        <div className="flex flex-col">
                                          <span className="text-2xl md:text-3xl font-black text-foreground tracking-tighter uppercase italic font-serif leading-none">
                                            {type.startsWith('cie') ? `CIE ${type.slice(3)}` : type.toUpperCase()} Archive • {year}
                                          </span>
                                          <span className="text-[11px] font-bold text-muted-foreground mt-2 uppercase tracking-[0.2em] opacity-60">
                                            {type === 'see' ? 'Semester End Examination' : `Continuous Internal Evaluation Phase ${type.slice(3)}`} • {year}
                                          </span>
                                        </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-10 px-8 text-center text-[11px] font-black text-muted-foreground uppercase tracking-widest bg-muted/5">
                                {subject?.code || 'EXAM'}-{year.slice(-2)}
                              </td>
                              <td className="py-10 px-8 text-right">
                                <div className="flex flex-col items-end gap-3">
                                  {group.map((res) => (
                                    <button 
                                      key={res.id}
                                      className="flex items-center justify-between gap-6 px-6 py-4 rounded-[20px] bg-muted/40 hover:bg-primary/10 text-sm font-black text-foreground hover:text-primary transition-all border border-transparent hover:border-primary/20 hover:scale-105 shadow-sm hover:shadow-lg min-w-[240px] group/item"
                                      onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title, unit: res.unit })}
                                    >
                                      <span className="truncate pr-4 tracking-tight">{formatTitle(res.title)}</span>
                                      <div className="study-open">
                                        <span>{res.type.startsWith('cie') ? `CIE ${res.type.slice(3)}` : res.type.toUpperCase()}</span>
                                        <Eye className="h-4 w-4" />
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          );
                        }) : (
                          <tr><td colSpan={3} className="py-12 text-center text-muted-foreground font-medium">No examination papers available for this subject.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile PYQ Cards */}
                  <div className="md:hidden space-y-4">
                    {Object.keys(groupPYQs()).length > 0 ? Object.entries(groupPYQs()).map(([cycle, group]) => {
                      const [type, year] = cycle.split('_');
                      return (
                        <div key={cycle} className="p-5 rounded-2xl border border-border bg-card space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                              <FileText className="h-6 w-6" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-base font-black text-foreground tracking-tight uppercase italic font-serif leading-tight">
                                {type.startsWith('cie') ? `CIE ${type.slice(3)}` : type.toUpperCase()} • {year}
                              </h3>
                              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60">
                                {type === 'see' ? 'Semester End Exam' : `CIE Phase ${type.slice(3)}`}
                              </span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            {group.map((res) => (
                              <button 
                                key={res.id}
                                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-muted/40 hover:bg-primary/10 text-sm font-black text-foreground hover:text-primary transition-all border border-transparent hover:border-primary/20"
                                onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title, unit: res.unit })}
                              >
                                <span className="truncate text-xs">{formatTitle(res.title)}</span>
                                <span className="study-open">Open <Eye size={16}/></span>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    }) : (
                      <div className="py-12 text-center text-muted-foreground font-medium rounded-2xl border border-dashed border-border">
                        No examination papers available.
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeSection === "books" && (
                <section className="animate-fade-in">
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black mb-6 sm:mb-10 border-b border-border pb-4 text-foreground">Textbooks & Reference</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-10">
                    {groupBooks().length > 0 ? groupBooks().map(([title, group]) => (
                      <div key={title} className="group relative p-6 sm:p-10 rounded-2xl sm:rounded-[50px] bg-card border border-border hover:shadow-2xl transition-all overflow-hidden flex flex-col h-full shadow-lg">
                        <div className="aspect-[4/5] bg-muted/30 rounded-2xl sm:rounded-[35px] mb-6 sm:mb-8 flex items-center justify-center p-6 sm:p-8 relative overflow-hidden shrink-0 border border-border/50">
                          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-purple-accent/10"></div>
                          <div className="relative z-10 w-full h-full border-4 border-foreground/5 p-6 flex flex-col justify-between items-center text-center">
                            <BookOpen className="h-12 w-12 text-foreground/5" />
                            <div className="w-20 h-1.5 bg-foreground/10 rounded-full"></div>
                            <span className="text-[11px] font-black uppercase tracking-[0.4em] text-muted-foreground opacity-50 italic">Academic Proof</span>
                          </div>
                        </div>
                        <div className="flex-1 flex flex-col text-center md:text-left">
                          <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-4 block">{group[0].year || 'Latest'} Edition</span>
                          <h3 className="text-2xl font-black text-foreground mb-8 leading-tight tracking-tight">{title}</h3>
                          
                          <div className="mt-auto space-y-3">
                            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest border-b border-border/50 pb-3 mb-6">Files ({group.length})</div>
                            {group.map((res) => (
                              <button 
                                key={res.id}
                                className="w-full flex items-center justify-between px-6 py-4 rounded-[20px] bg-muted/40 hover:bg-primary/10 text-sm font-black text-foreground hover:text-primary transition-all border border-transparent hover:border-primary/20 group/item shadow-sm"
                                onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title })}
                              >
                                <span className="truncate pr-4 tracking-tight">{formatTitle(res.title)}</span>
                                <span className="study-open">Open <Eye size={16}/></span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="col-span-full py-20 text-center border border-dashed border-border rounded-[40px] bg-white/[0.01]">
                        <p className="text-muted-foreground font-medium">Reference books are being curated for this subject.</p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeSection === "syllabus" && (
                <section className="animate-fade-in space-y-10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-4">
                      <h2 className="text-3xl sm:text-4xl font-black tracking-tighter uppercase font-sans text-foreground">Course Syllabus &amp; Scheme</h2>
                      <p className="text-muted-foreground font-medium opacity-60 max-w-xl">Official subject-wise syllabus documents, unit weightage, and assessment scheme.</p>
                    </div>
                    <Button
                      variant="outline"
                      className="rounded-xl h-11 px-5 font-bold shrink-0"
                      onClick={() => navigate(`/syllabus?semester=${subject.semester_id}`)}
                    >
                      <Layers className="h-4 w-4 mr-2" />
                      Full Semester Syllabus
                    </Button>
                  </div>

                  {syllabusResources.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                      {syllabusResources.map((res) => (
                        <div
                          key={res.id}
                          className="p-6 sm:p-8 rounded-[32px] border border-border bg-card hover:border-primary/40 transition-all shadow-lg flex flex-col justify-between gap-6"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                              <FileText className="h-6 w-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className="text-[10px] font-black text-primary uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/20">
                                  Syllabus
                                </span>
                                {res.year && (
                                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                                    {res.year}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-xl font-black text-foreground tracking-tight leading-snug">
                                {formatTitle(res.title)}
                              </h3>
                              {res.description && (
                                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{res.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 pt-2 border-t border-border/40">
                            <Button
                              className="flex-1 rounded-xl h-11 font-black text-xs uppercase tracking-widest gap-2"
                              onClick={() => setPreviewFile({ id: res.id, type: res.type, url: res.file_url, title: res.title, unit: res.unit })}
                            >
                              <Eye className="h-4 w-4" />
                              Open Syllabus
                            </Button>
                            {isSafeHttpUrl(res.file_url) && (
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-11 w-11 rounded-xl shrink-0"
                                aria-label="Open original syllabus source"
                                onClick={() => window.open(res.file_url, "_blank", "noopener,noreferrer")}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-16 px-6 text-center border border-dashed border-border rounded-[32px] bg-card/30 space-y-4">
                      <p className="text-muted-foreground font-medium">
                        No dedicated syllabus PDF uploaded for this subject yet. Check the combined semester syllabus book if available.
                      </p>
                      <Button
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => navigate(`/syllabus?semester=${subject.semester_id}`)}
                      >
                        Open Semester {subject.semester?.order || ""} Master Syllabus
                      </Button>
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        )}
      </main>
      {/* Institutional Asset Preview Portal - 'The Immersive Reader' */}
      <Dialog open={!!previewFile} onOpenChange={() => setPreviewFile(null)}>
        <DialogContent className="cs-file-reader [&>button.absolute]:hidden max-w-[100vw] w-screen h-[100dvh] p-0 m-0 bg-background/95 backdrop-blur-2xl border-none rounded-none overflow-hidden flex flex-col gap-0 shadow-none animate-in fade-in zoom-in-100 duration-300 z-[100]">
          
          {/* Reader Header - 'Tactile Navigation' */}
          <header className="px-4 sm:px-8 h-16 sm:h-24 border-b border-border/40 flex items-center justify-between shrink-0 bg-card/60 relative z-[110]">
            <div className="flex items-center gap-3 sm:gap-6 min-w-0 flex-1">
              <Button 
                variant="ghost" 
                size="icon" 
                aria-label="Back to subject"
                className="shrink-0 w-12 h-12 rounded-2xl bg-muted/40 hover:bg-primary/10 hover:text-primary transition-all border border-transparent hover:border-primary/20 rotate-180 group"
                onClick={() => setPreviewFile(null)}
              >
                <ChevronRight className="h-6 w-6 group-hover:translate-x-1 transition-transform" />
              </Button>
              
              <div className="flex flex-col min-w-0">
                <DialogTitle className="text-base sm:text-2xl md:text-3xl font-black text-foreground font-serif tracking-tight leading-none mb-1 sm:mb-2 flex items-center gap-2 sm:gap-3 truncate">
                  <span className="truncate">{previewFile?.title}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-primary/10 border border-primary/20 text-[10px] font-black tracking-widest text-primary uppercase">
                    {previewFile ? getFileExtension(previewFile.url) : ''}
                  </span>
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Preview this file, share its link, or open the original source if the preview fails.
                </DialogDescription>
                <div className="hidden sm:flex items-center gap-3">
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60 italic font-serif">
                    {previewFile?.unit ? `Unit ${previewFile.unit.replace('Unit ', '')}` : 'Study resource'}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-primary/20"></span>
                  <span className="text-muted-foreground text-[9px] font-bold uppercase tracking-widest opacity-60">File preview</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden xl:flex items-center gap-2 mr-4 p-1.5 rounded-2xl bg-muted/20 border border-border/50">
                {previewFile && subject && (
                  <>
                    <Button
                      variant={fileCompleted ? "secondary" : "ghost"}
                      size="sm"
                      className={`rounded-xl h-10 px-4 text-[11px] font-black uppercase tracking-widest ${fileCompleted ? "text-emerald-500" : ""}`}
                      onClick={() => {
                        const done = toggleResourceCompleted(
                          subject.id,
                          previewFile.id || previewFile.url
                        );
                        setFileCompleted(done);
                        toast({ title: done ? "Marked as Studied" : "Removed Studied Check" });
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1.5" />
                      {fileCompleted ? "Studied" : "Mark Done"}
                    </Button>
                    <Button
                      variant={resourceSaved ? "secondary" : "ghost"}
                      size="sm"
                      className="rounded-xl h-10 px-4 text-[11px] font-black uppercase tracking-widest"
                      onClick={() => {
                        const next = toggleSavedResource({
                          id: previewFile.id || previewFile.url,
                          title: previewFile.title,
                          fileUrl: previewFile.url,
                          type: previewFile.type || activeSection,
                          unit: previewFile.unit,
                          subjectId: subject.id,
                          subjectName: subject.name,
                        });
                        setResourceSaved(next);
                        toast({ title: next ? "Saved to Library" : "Removed from Saved" });
                      }}
                    >
                      <BookMarked className="h-4 w-4 mr-1.5" />
                      {resourceSaved ? "Saved" : "Bookmark"}
                    </Button>
                  </>
                )}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="rounded-xl h-10 px-5 text-[11px] font-black uppercase tracking-widest text-foreground/70 hover:text-primary hover:bg-primary/5 border border-transparent hover:border-primary/10"
                  onClick={() => {
                    if (previewFile?.url && isSafeHttpUrl(previewFile.url)) {
                      window.open(previewFile.url, '_blank', 'noopener,noreferrer');
                      void triggerNotificationPromptOnAction("resource");
                    }
                  }}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Source
                </Button>
                <Button 
                  variant="default" 
                  size="sm" 
                  className="rounded-xl h-10 px-6 text-[11px] font-black uppercase tracking-widest shadow-xl shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                  onClick={() => {
                    if (previewFile?.url && isSafeHttpUrl(previewFile.url)) {
                      window.open(getDriveDownloadUrl(previewFile.url), '_blank', 'noopener,noreferrer');
                      void triggerNotificationPromptOnAction("download");
                    }
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
              
              <Button 
                variant="ghost" 
                aria-label="Close preview"
                className="w-12 h-12 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all border border-transparent hover:border-border/40"
                onClick={() => setPreviewFile(null)}
              >
                <X className="h-6 w-6" />
              </Button>
            </div>
          </header>
          
          {previewFile && <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-card px-4 py-2 text-sm shrink-0">
            <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 font-semibold hover:text-primary"
              onClick={() => void handleShareLink(previewFile.title, sharedUrl({section:activeSection,resource:String(previewFile.id || previewFile.url)}))}>
              <Share2 size={16}/> Share file
            </button>
            {isSafeHttpUrl(previewFile.url) && <a className="inline-flex min-h-10 items-center gap-2 text-primary font-medium hover:underline" href={previewFile.url} target="_blank" rel="noopener noreferrer">
              <span className="hidden sm:inline">Preview not opening?</span> Open source <ExternalLink size={16}/>
            </a>}
          </div>}
          <div className="flex-1 min-h-0 w-full bg-muted/10 relative overflow-hidden flex flex-col items-center">
            
            {/* Elegant Background Texture */}
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none select-none overflow-hidden z-0">
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[40rem] font-black font-serif italic text-foreground tracking-tighter leading-none opacity-10">
                 {previewFile?.title.charAt(0)}
               </div>
            </div>

            <div className="relative z-10 w-full flex-1 min-h-0 max-w-[1400px] shadow-[0_40px_100px_rgba(0,0,0,0.1)] border-x border-border/50 flex flex-col bg-background overflow-hidden">
               {previewFile && (
                 <Suspense fallback={<p role="status" className="m-auto">Opening file...</p>}>
                   <UniversalFileViewer url={previewFile.url} title={previewFile.title} />
                 </Suspense>
               )}
            </div>

            {/* Context Footer (Mobile Only Sync) */}
            <div className="xl:hidden w-full p-2 sm:p-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-card border-t border-border/40 flex items-center justify-between gap-2 shrink-0 z-[110]">
                {previewFile && subject && (
                  <>
                    <Button
                      variant={fileCompleted ? "default" : "outline"}
                      size="icon"
                      aria-label="Mark studied"
                      className={`h-11 w-11 rounded-2xl shrink-0 ${fileCompleted ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}`}
                      onClick={() => {
                        const done = toggleResourceCompleted(
                          subject.id,
                          previewFile.id || previewFile.url
                        );
                        setFileCompleted(done);
                        toast({ title: done ? "Marked as Studied" : "Removed Studied Check" });
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={resourceSaved ? "default" : "outline"}
                      size="icon"
                      aria-label="Bookmark resource"
                      className="h-11 w-11 rounded-2xl shrink-0"
                      onClick={() => {
                        const next = toggleSavedResource({
                          id: previewFile.id || previewFile.url,
                          title: previewFile.title,
                          fileUrl: previewFile.url,
                          type: previewFile.type || activeSection,
                          unit: previewFile.unit,
                          subjectId: subject.id,
                          subjectName: subject.name,
                        });
                        setResourceSaved(next);
                        toast({ title: next ? "Saved to Library" : "Removed from Saved" });
                      }}
                    >
                      <BookMarked className="h-4 w-4" />
                    </Button>
                  </>
                )}
                <Button 
                  variant="outline" 
                  className="flex-1 px-1 sm:px-4 h-11 rounded-2xl bg-muted/20 border-border text-[10px] font-black uppercase tracking-widest"
                  onClick={() => {
                    if (previewFile?.url && isSafeHttpUrl(previewFile.url)) {
                      window.open(previewFile.url, '_blank', 'noopener,noreferrer');
                      void triggerNotificationPromptOnAction("resource");
                    }
                  }}
                >
                  <ExternalLink className="h-4 w-4 mr-2 text-primary" />
                  Source
                </Button>
                <Button 
                  className="flex-1 px-1 sm:px-4 h-11 rounded-2xl shadow-xl shadow-primary/20 text-[10px] font-black uppercase tracking-widest"
                  onClick={() => {
                    if (previewFile?.url && isSafeHttpUrl(previewFile.url)) {
                      window.open(getDriveDownloadUrl(previewFile.url), '_blank', 'noopener,noreferrer');
                      void triggerNotificationPromptOnAction("download");
                    }
                  }}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Save
                </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      

      <Footer />
    </div>
  );
}
