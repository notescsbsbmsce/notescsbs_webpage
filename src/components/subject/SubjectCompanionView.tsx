import { useEffect, useMemo, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SEOHead } from "@/components/SEOHead";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  APP_LIBRARY_EVENT,
  isResourceSaved,
  isSubjectSaved,
  toggleSavedResource,
  toggleSavedSubject,
} from "@/lib/app-bookmarks";
import {
  APP_PROFILE_EVENT,
  getCompletedResourceIds,
  getCompletedUnits,
  getLastOpenedFile,
  isUnitCompleted,
  recordLastOpenedFile,
  toggleResourceCompleted,
  toggleUnitCompleted,
} from "@/lib/app-profile";
import {
  downloadResourceOffline,
  isExternalEmbedHost,
} from "@/lib/app-downloads";
import {
  fetchPublicSemesters,
  getDriveDownloadUrl,
  isSyllabusResource,
  normalizeSubjectMode,
  type Semester,
} from "@/lib/public-rest";
import { triggerNotificationPromptOnAction } from "@/lib/push-notifications";
import { SubjectHeader } from "./SubjectHeader";
import { SubjectNotesUnits } from "./SubjectNotesUnits";
import { UnitResourceSheet } from "./UnitResourceSheet";
import { DocumentReaderModal } from "./DocumentReaderModal";
import { SubjectPyqsTab } from "./SubjectPyqsTab";
import { ExamPrepSheet } from "./ExamPrepSheet";
import { SubjectLabsTab } from "./SubjectLabsTab";
import { SubjectBooksTab } from "./SubjectBooksTab";
import { SubjectSyllabusTab } from "./SubjectSyllabusTab";
import {
  getSectionFromType,
  getUnitNumber,
  openExternalUrl,
  type SubjectDetailData,
  type SubjectResource,
  type SubjectSectionKey,
} from "./types";

interface SubjectCompanionViewProps {
  subject?: SubjectDetailData | null;
  isLoading: boolean;
}

export function SubjectCompanionView({
  subject,
  isLoading,
}: SubjectCompanionViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<SubjectSectionKey>("notes");
  const [selectedUnitNum, setSelectedUnitNum] = useState<number | null>(null);
  const [examPrepOpen, setExamPrepOpen] = useState(false);
  const [readerFile, setReaderFile] = useState<{
    id?: string;
    type?: string;
    url: string;
    title: string;
    unit?: string;
  } | null>(null);
  const [subjectSaved, setSubjectSaved] = useState(false);
  const [completedUnits, setCompletedUnits] = useState<string[]>([]);
  const [completedResIds, setCompletedResIds] = useState<string[]>([]);
  const [, setLibraryVersion] = useState(0);

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
    staleTime: 1000 * 60 * 10,
  });

  const semesterLabel = useMemo(() => {
    if (!subject) return "";
    const matched = semesters.find((s) => s.id === subject.semester_id);
    if (matched?.name) return matched.name;
    if (matched?.order) return `Semester ${matched.order}`;
    return `Semester ${subject.semester_id}`;
  }, [semesters, subject]);

  const subjectMode = subject
    ? normalizeSubjectMode({
        is_lab: Boolean(subject.is_lab),
        subject_type: subject.subject_type,
      })
    : "theory";

  const resources = useMemo(() => subject?.resources || [], [subject]);

  const noteResources = useMemo(
    () => resources.filter((r) => r.type === "notes"),
    [resources]
  );
  const labResources = useMemo(
    () => resources.filter((r) => r.type === "lab"),
    [resources]
  );
  const pyqResources = useMemo(
    () => resources.filter((r) => ["cie1", "cie2", "cie3", "see"].includes(r.type)),
    [resources]
  );
  const syllabusResources = useMemo(
    () => resources.filter((r) => isSyllabusResource(r)),
    [resources]
  );
  const bookResources = useMemo(
    () => resources.filter((r) => r.type === "book" && !isSyllabusResource(r)),
    [resources]
  );

  const unitGroups = useMemo(() => {
    return [1, 2, 3, 4, 5].map((num) => {
      const label = `Unit ${num}`;
      const items = noteResources.filter((r) => {
        const uNum = getUnitNumber(r.unit);
        return uNum === num;
      });
      return { unitNum: num, label, items };
    });
  }, [noteResources]);

  const availableTabs = useMemo(() => {
    const tabs: { key: SubjectSectionKey; label: string }[] = [];
    if (subjectMode === "lab") {
      tabs.push({ key: "lab", label: "Lab" });
      tabs.push({ key: "syllabus", label: "Syllabus" });
      if (noteResources.length > 0) tabs.push({ key: "notes", label: "Notes" });
      if (pyqResources.length > 0) tabs.push({ key: "pyq", label: "PYQs" });
      tabs.push({ key: "books", label: "Books & QB" });
    } else if (subjectMode === "integrated") {
      tabs.push({ key: "notes", label: "Notes" });
      tabs.push({ key: "syllabus", label: "Syllabus" });
      tabs.push({ key: "lab", label: "Lab" });
      tabs.push({ key: "pyq", label: "PYQs" });
      tabs.push({ key: "books", label: "Books & QB" });
    } else {
      tabs.push({ key: "notes", label: "Notes" });
      tabs.push({ key: "syllabus", label: "Syllabus" });
      tabs.push({ key: "pyq", label: "PYQs" });
      tabs.push({ key: "books", label: "Books & QB" });
      if (labResources.length > 0) tabs.push({ key: "lab", label: "Lab" });
    }
    return tabs;
  }, [subjectMode, noteResources.length, pyqResources.length, labResources.length]);

  useEffect(() => {
    if (!subject) return;
    const sync = () => {
      setSubjectSaved(isSubjectSaved(subject.id));
      setCompletedUnits(getCompletedUnits(subject.id));
      setCompletedResIds(getCompletedResourceIds(subject.id));
      setLibraryVersion((v) => v + 1);
    };
    sync();
    window.addEventListener(APP_LIBRARY_EVENT, sync);
    window.addEventListener(APP_PROFILE_EVENT, sync);
    return () => {
      window.removeEventListener(APP_LIBRARY_EVENT, sync);
      window.removeEventListener(APP_PROFILE_EVENT, sync);
    };
  }, [subject]);

  // Honor ?section=, ?unit=, and ?resource= deep links
  useEffect(() => {
    if (!subject) return;
    const sec = searchParams.get("section") as SubjectSectionKey | null;
    const unitParam = searchParams.get("unit");
    const resourceParam = searchParams.get("resource");

    if (sec && availableTabs.some((t) => t.key === sec)) {
      setActiveTab(sec);
    } else if (!availableTabs.some((t) => t.key === activeTab)) {
      setActiveTab(availableTabs[0]?.key || "notes");
    }

    if (unitParam && /^[1-5]$/.test(unitParam)) {
      setSelectedUnitNum(parseInt(unitParam, 10));
    }

    if (resourceParam) {
      const target = resources.find(
        (r) => String(r.id) === resourceParam || r.file_url === resourceParam
      );
      if (target) {
        setActiveTab(getSectionFromType(target.type, target.title));
        openFile(target);
        const next = new URLSearchParams(searchParams);
        next.delete("resource");
        setSearchParams(next, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject?.id, searchParams.toString()]);

  const openFile = (res: SubjectResource) => {
    if (!subject) return;
    const fileObj = {
      id: String(res.id || res.file_url),
      type: res.type,
      url: res.file_url,
      title: res.title,
      unit: res.unit,
    };
    setReaderFile(fileObj);
    recordLastOpenedFile({
      id: fileObj.id,
      url: fileObj.url,
      title: fileObj.title,
      type: res.type,
      unit: res.unit,
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
    });
    window.setTimeout(() => {
      void triggerNotificationPromptOnAction("resource");
    }, 650);
  };

  const handleToggleSaveResource = (res: SubjectResource) => {
    if (!subject) return;
    const added = toggleSavedResource({
      id: String(res.id || res.file_url),
      title: res.title,
      fileUrl: res.file_url,
      type: res.type,
      unit: res.unit,
      subjectId: subject.id,
      subjectName: subject.name,
    });
    toast({
      title: added ? "Saved to library" : "Removed from saved",
      description: added ? "Find it anytime under Saved." : undefined,
    });
  };

  const handleDownloadResource = async (res: SubjectResource) => {
    if (!subject) return;
    if (isExternalEmbedHost(res.file_url)) {
      await downloadResourceOffline({
        id: String(res.id || res.file_url),
        title: res.title,
        fileUrl: res.file_url,
        type: res.type,
        unit: res.unit,
        subjectId: subject.id,
        subjectName: subject.name,
      });
      toast({
        title: "Opening external download",
        description: "Google-hosted files are managed online or via your browser.",
      });
      await openExternalUrl(getDriveDownloadUrl(res.file_url));
      void triggerNotificationPromptOnAction("download");
      return;
    }

    toast({ title: "Downloading for offline reading..." });
    const record = await downloadResourceOffline({
      id: String(res.id || res.file_url),
      title: res.title,
      fileUrl: res.file_url,
      type: res.type,
      unit: res.unit,
      subjectId: subject.id,
      subjectName: subject.name,
    });
    toast({
      title: record.status === "available" ? "Available offline" : "Could not cache offline",
      description:
        record.status === "available"
          ? "Saved inside Your library → Downloads."
          : record.errorMessage || "Open online or retry later.",
    });
    void triggerNotificationPromptOnAction("download");
  };

  const handleDownloadAvailableNotes = () => {
    const directFiles = noteResources.filter((r) => !isExternalEmbedHost(r.file_url));
    if (directFiles.length === 0) {
      toast({
        title: "Online-only external slides",
        description: "Open any unit to download or view Google Drive files in your browser.",
      });
      return;
    }
    directFiles.forEach((f) => {
      void handleDownloadResource(f);
    });
  };

  const handleShare = async (title: string, url: string) => {
    if (Capacitor.isNativePlatform()) {
      try {
        const { Share } = await import("@capacitor/share");
        await Share.share({
          title,
          text: `${title} (Notes CSBS)`,
          url,
          dialogTitle: "Share resource link",
        });
        return;
      } catch {
        // user cancelled or plugin unavailable
      }
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied" });
    } catch {
      toast({ title: "Share link ready", description: url });
    }
  };

  if (isLoading || !subject) {
    return (
      <div className="min-h-screen bg-background px-5 pt-16 space-y-4">
        <Skeleton className="h-10 w-10 rounded" />
        <Skeleton className="h-8 w-3/4 rounded" />
        <Skeleton className="h-20 rounded-md" />
        <Skeleton className="h-60 rounded-md" />
      </div>
    );
  }

  const lastFile = getLastOpenedFile();
  const activeUnitObj =
    selectedUnitNum !== null
      ? unitGroups.find((g) => g.unitNum === selectedUnitNum) || {
          unitNum: selectedUnitNum,
          label: `Unit ${selectedUnitNum}`,
          items: [],
        }
      : null;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
      <SEOHead
        title={`${subject.name} (${subject.code}) · NOTESCSBS`}
        description={`Lecture notes, PYQs, and lab materials for ${subject.name}.`}
        canonicalPath={`/subject/${subject.id}`}
      />

      <SubjectHeader
        name={subject.name}
        code={subject.code}
        semesterLabel={semesterLabel}
        mode={subjectMode}
        unitCount={5}
        activeTab={activeTab}
        availableTabs={availableTabs}
        saved={subjectSaved}
        onBack={() => navigate(-1)}
        onToggleSave={() => {
          const added = toggleSavedSubject({
            id: subject.id,
            name: subject.name,
            code: subject.code,
            semesterId: subject.semester_id,
            mode: subjectMode,
          });
          toast({ title: added ? "Subject saved" : "Removed from saved" });
        }}
        onTabChange={setActiveTab}
      />

      <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24">
        {activeTab === "notes" && (
          <SubjectNotesUnits
            subjectId={subject.id}
            unitGroups={unitGroups}
            completedUnits={completedUnits}
            hasLastOpenedInUnit={(unitLabel) =>
              Boolean(
                lastFile &&
                  lastFile.subjectId === subject.id &&
                  lastFile.unit === unitLabel
              )
            }
            onSelectUnit={(num) => setSelectedUnitNum(num)}
            onDownloadAvailable={handleDownloadAvailableNotes}
          />
        )}

        {activeTab === "syllabus" && (
          <SubjectSyllabusTab
            syllabi={syllabusResources}
            semesterLabel={semesterLabel}
            isResourceSavedFn={(id) => isResourceSaved(id)}
            onToggleSave={handleToggleSaveResource}
            onOpenSyllabus={(item) => openFile(item)}
            onDownloadSyllabus={(item) => void handleDownloadResource(item)}
          />
        )}

        {activeTab === "pyq" && (
          <SubjectPyqsTab
            papers={pyqResources}
            completedResourceIds={completedResIds}
            onOpenPaper={(paper) => openFile(paper)}
            onCreateStudyPlan={() => setExamPrepOpen(true)}
          />
        )}

        {activeTab === "lab" && (
          <SubjectLabsTab
            labs={labResources}
            onOpenLab={(item) => openFile(item)}
          />
        )}

        {activeTab === "books" && (
          <SubjectBooksTab
            books={bookResources}
            onOpenBook={(item) => openFile(item)}
          />
        )}
      </main>

      {/* Screen 06: Unit Resource List (yields cleanly while reader is open to avoid stacked dialogs) */}
      {activeUnitObj && (
        <UnitResourceSheet
          open={selectedUnitNum !== null && !readerFile}
          onClose={() => setSelectedUnitNum(null)}
          subjectId={subject.id}
          subjectName={subject.name}
          subjectCode={subject.code}
          semesterLabel={semesterLabel}
          selectedUnitNum={activeUnitObj.unitNum}
          onSelectUnitNum={setSelectedUnitNum}
          items={activeUnitObj.items}
          unitStudied={isUnitCompleted(subject.id, activeUnitObj.label)}
          onToggleUnitStudied={() => {
            const done = toggleUnitCompleted(subject.id, activeUnitObj.label);
            toast({
              title: done
                ? `${activeUnitObj.label} marked as studied`
                : `${activeUnitObj.label} unmarked`,
            });
          }}
          isResourceSavedFn={(id) => isResourceSaved(id)}
          onToggleSaveResource={handleToggleSaveResource}
          onOpenResource={(res) => openFile(res)}
          onDownloadResource={(res) => void handleDownloadResource(res)}
        />
      )}

      {/* Screen 10 - Exam Study Checklist */}
      <ExamPrepSheet
        open={examPrepOpen}
        onClose={() => setExamPrepOpen(false)}
        subjectId={subject.id}
        subjectName={subject.name}
      />

      {/* Screen 07 - Focused Document Reader */}
      <DocumentReaderModal
        file={readerFile}
        subjectName={subject.name}
        saved={readerFile ? isResourceSaved(String(readerFile.id || readerFile.url)) : false}
        onClose={() => setReaderFile(null)}
        onToggleSave={() => {
          if (!readerFile) return;
          const match = resources.find(
            (r) => String(r.id) === readerFile.id || r.file_url === readerFile.url
          );
          if (match) {
            handleToggleSaveResource(match);
          } else {
            toggleSavedResource({
              id: String(readerFile.id || readerFile.url),
              title: readerFile.title,
              fileUrl: readerFile.url,
              type: readerFile.type || activeTab,
              unit: readerFile.unit,
              subjectId: subject.id,
              subjectName: subject.name,
            });
          }
          if (["cie1", "cie2", "cie3", "see"].includes(readerFile.type || "")) {
            toggleResourceCompleted(subject.id, String(readerFile.id || readerFile.url));
          }
        }}
        onDownload={() => {
          if (!readerFile) return;
          const match = resources.find(
            (r) => String(r.id) === readerFile.id || r.file_url === readerFile.url
          );
          void handleDownloadResource(
            match || {
              id: String(readerFile.id || readerFile.url),
              title: readerFile.title,
              file_url: readerFile.url,
              type: (readerFile.type as SubjectResource["type"]) || "notes",
              unit: readerFile.unit,
              year: "",
            }
          );
        }}
        onShare={() => {
          if (!readerFile) return;
          void handleShare(readerFile.title, readerFile.url);
        }}
      />
    </div>
  );
}
