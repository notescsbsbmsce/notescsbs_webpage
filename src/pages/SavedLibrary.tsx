import { SubjectEmblem } from "@/components/subject/SubjectEmblem";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent, DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { DocumentReaderModal } from "@/components/subject/DocumentReaderModal";
import {
  APP_LIBRARY_EVENT,
  clearRecentSubjects,
  createSavedCollection,
  deleteSavedCollection,
  getRecentSubjects,
  getSavedCollections,
  getSavedResources,
  getSavedSubjects,
  toggleResourceInCollection,
  toggleSavedResource,
  toggleSavedSubject,
  type RecentSubject,
  type SavedCollection,
  type SavedResource,
  type SavedSubject,
} from "@/lib/app-bookmarks";
import {
  APP_DOWNLOADS_EVENT,
  downloadResourceOffline,
  getOfflineBlobUrl,
  getOfflineDownloads,
  getTotalOfflineBytes,
  removeOfflineDownload,
  type OfflineDownloadItem,
} from "@/lib/app-downloads";
import { formatBytes } from "@/lib/app-planner";
import { isSyllabusResource } from "@/lib/public-rest";
import { openExternalUrl } from "@/components/subject/types";
import {
  BookMarked,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Info,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "@/components/icons";

type LibraryTab = "saved" | "downloads" | "recent";
type TypeFilter = "all" | "notes" | "pyq" | "lab" | "syllabus";

function sectionForType(type: string, title = ""): string {
  if (isSyllabusResource({ type, title })) return "syllabus";
  if (type === "lab") return "lab";
  if (type === "book") return "books";
  if (["cie1", "cie2", "cie3", "see"].includes(type)) return "pyq";
  return "notes";
}

/**
 * Screens 12 & 13 - Saved Resources, Personal Collections & Offline Downloads.
 */
export default function SavedLibrary() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const tabParam = searchParams.get("tab");
  const activeTab: LibraryTab =
    tabParam === "downloads"
      ? "downloads"
      : tabParam === "recent"
        ? "recent"
        : "saved";

  const [savedSubjects, setSavedSubjects] = useState<SavedSubject[]>(() => getSavedSubjects());
  const [savedResources, setSavedResources] = useState<SavedResource[]>(() => getSavedResources());
  const [collections, setCollections] = useState<SavedCollection[]>(() => getSavedCollections());
  const [recents, setRecents] = useState<RecentSubject[]>(() => getRecentSubjects());
  const [downloads, setDownloads] = useState<OfflineDownloadItem[]>(() => getOfflineDownloads());
  const [totalBytes, setTotalBytes] = useState<number>(() => getTotalOfflineBytes());

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [newColOpen, setNewColOpen] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [assignResource, setAssignResource] = useState<SavedResource | null>(null);
  const [offlineReaderFile, setOfflineReaderFile] = useState<{
    id: string;
    url: string;
    title: string;
    subjectName: string;
    unit?: string;
    type: string;
    isBlob: boolean;
  } | null>(null);

  useEffect(() => {
    const syncLib = () => {
      setSavedSubjects(getSavedSubjects());
      setSavedResources(getSavedResources());
      setCollections(getSavedCollections());
      setRecents(getRecentSubjects());
    };
    const syncDl = () => {
      setDownloads(getOfflineDownloads());
      setTotalBytes(getTotalOfflineBytes());
    };
    window.addEventListener(APP_LIBRARY_EVENT, syncLib);
    window.addEventListener(APP_DOWNLOADS_EVENT, syncDl);
    window.addEventListener("storage", syncLib);
    window.addEventListener("storage", syncDl);
    return () => {
      window.removeEventListener(APP_LIBRARY_EVENT, syncLib);
      window.removeEventListener(APP_DOWNLOADS_EVENT, syncDl);
      window.removeEventListener("storage", syncLib);
      window.removeEventListener("storage", syncDl);
    };
  }, []);

  const setTab = (tab: LibraryTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "saved") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const cleanQ = query.trim().toLowerCase();

  const activeCollection = useMemo(
    () => collections.find((c) => c.id === activeCollectionId) || null,
    [collections, activeCollectionId]
  );

  const filteredResources = useMemo(() => {
    return savedResources.filter((r) => {
      if (activeCollection && !activeCollection.resourceIds.includes(String(r.id))) {
        return false;
      }
      if (typeFilter === "notes" && r.type !== "notes") return false;
      if (typeFilter === "lab" && r.type !== "lab") return false;
      if (typeFilter === "syllabus" && !isSyllabusResource(r)) return false;
      if (typeFilter === "pyq" && !["cie1", "cie2", "cie3", "see"].includes(r.type)) {
        return false;
      }
      if (cleanQ) {
        return (
          r.title.toLowerCase().includes(cleanQ) ||
          r.subjectName.toLowerCase().includes(cleanQ)
        );
      }
      return true;
    });
  }, [savedResources, activeCollection, typeFilter, cleanQ]);

  const availableFiles = downloads.filter((d) => d.status === "available");
  const activityFiles = downloads.filter((d) => d.status !== "available");

  const handleCloseOfflineReader = () => {
    if (offlineReaderFile?.isBlob && offlineReaderFile.url.startsWith("blob:")) {
      URL.revokeObjectURL(offlineReaderFile.url);
    }
    setOfflineReaderFile(null);
  };

  const handleOpenOffline = async (item: OfflineDownloadItem) => {
    if (item.status === "available") {
      const blobUrl = await getOfflineBlobUrl(item.fileUrl, item);
      if (blobUrl) {
        setOfflineReaderFile({
          id: item.id,
          url: blobUrl,
          title: item.title,
          subjectName: item.subjectName,
          unit: item.unit,
          type: item.type,
          isBlob: true,
        });
        return;
      }
    }
    await openExternalUrl(item.fileUrl);
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createSavedCollection(newColName)) return;
    setNewColName("");
    setNewColOpen(false);
    toast({ title: "Collection created" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Your Library · NOTESCSBS"
        description="Saved subjects, bookmarked notes, offline downloads, and recently opened resources."
        canonicalPath="/saved"
      />
      <Header />

      <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 space-y-5">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Saved
          </p>
          <h1 className="text-[28px] font-bold tracking-tight leading-tight">
            Your library
          </h1>
          <p className="text-xs text-muted-foreground">
            {activeTab === "downloads"
              ? "Study files cached on this device."
              : "Keep important material within reach."}
          </p>
        </div>

        {/* Underline Tabs: Saved | Downloads | Recent */}
        <div className="flex items-center gap-6 border-b border-border">
          {(
            [
              { key: "saved", label: "Saved" },
              { key: "downloads", label: "Downloads" },
              { key: "recent", label: "Recent" },
            ] as const
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`relative pb-3 text-sm min-h-[40px] transition-colors ${
                  active
                    ? "font-bold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-t-sm bg-primary"
                  />
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "saved" && (
          <div className="space-y-5">
            <div className="relative flex items-center">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 pointer-events-none" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your saved notes"
                className="h-10 pl-10 rounded-md bg-card border-border text-sm"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "notes", label: "Notes" },
                  { key: "pyq", label: "PYQs" },
                  { key: "lab", label: "Lab" },
                  { key: "syllabus", label: "Syllabus" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setTypeFilter(chip.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold border min-h-[38px] transition-colors ${
                    typeFilter === chip.key
                      ? "bg-primary/14 text-primary border-primary/35"
                      : "bg-card text-muted-foreground border-border"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Pinned Subjects */}
            {savedSubjects.length > 0 && typeFilter === "all" && !cleanQ && (
              <section className="space-y-2">
                <h2 className="text-[14px] font-bold text-foreground">
                  Pinned subjects ({savedSubjects.length})
                </h2>
                <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                  {savedSubjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center gap-3 px-3.5 py-3 min-h-[56px]"
                    >
                      <Link to={`/subject/${sub.id}`} className="min-w-0 flex-1 flex gap-3 items-center min-h-11">
                        <SubjectEmblem name={sub.name} code={sub.code}/><div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {sub.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {sub.code} · Subject shortcut
                        </p></div>
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSavedSubject(sub)}
                        aria-label="Remove bookmark"
                        className="p-3 text-primary"
                      >
                        <BookMarked className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Saved Resource IDs */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-bold text-foreground">
                  {activeCollection ? activeCollection.name : "Saved resources"}
                </h2>
                <div className="flex items-center gap-3">
                  {activeCollection && (
                    <button
                      type="button"
                      onClick={() => setActiveCollectionId(null)}
                      className="inline-flex items-center rounded-full border border-border bg-card px-2.5 min-h-[32px] text-xs font-semibold text-primary hover:border-primary/40"
                    >
                      Show all
                    </button>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    {filteredResources.length}{" "}
                    {filteredResources.length === 1 ? "item" : "items"}
                  </span>
                </div>
              </div>

              {filteredResources.length > 0 ? (
                <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                  {filteredResources.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center gap-3 px-3.5 py-3 min-h-[58px]"
                    >
                      <span
                        style={{
                          backgroundColor: "var(--tone-sage, #EAF2FE)",
                          color: "var(--tone-sage-ink, #1D4ED8)",
                        }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                      >
                        <FileText className="h-4 w-4" />
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/subject/${r.subjectId}?section=${sectionForType(
                              r.type,
                              r.title
                            )}&resource=${encodeURIComponent(r.id)}`
                          )
                        }
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-sm font-semibold text-foreground truncate">
                          {r.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {r.subjectName} · {r.type.toUpperCase()}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAssignResource(r)}
                        aria-label="Add to collection"
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-secondary/50 text-foreground hover:bg-muted shrink-0"
                      >
                        <Layers className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSavedResource(r)}
                        aria-label="Remove saved resource"
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-primary/30 bg-primary/12 text-primary shrink-0"
                      >
                        <BookMarked className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                  {activeCollection
                    ? "No items assigned to this collection yet."
                    : "No saved resources yet. Open any unit or reader to bookmark items here."}
                </div>
              )}
            </section>

            {/* Personal Collections */}
            <section className="space-y-2">
              <h2 className="text-[14px] font-bold text-foreground">Organise</h2>
              <button
                type="button"
                onClick={() => setNewColOpen(true)}
                className="w-full flex items-center gap-3 rounded-md border border-border bg-card px-3.5 py-3 min-h-[56px] text-left hover:border-primary/40 transition-colors"
              >
                <span
                  style={{
                    backgroundColor: "var(--tone-sand, #F5F1EA)",
                    color: "var(--tone-sand-ink, #6B4E16)",
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                >
                  <Plus className="h-4 w-4" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    Create collection
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Group notes for your next exam
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>

              {collections.length > 0 && (
                <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                  {collections.map((col) => {
                    const selected = activeCollectionId === col.id;
                    return (
                      <div
                        key={col.id}
                        className={`flex items-center justify-between gap-3 px-4 py-3 ${
                          selected ? "bg-secondary/50" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setActiveCollectionId((prev) => (prev === col.id ? null : col.id))
                          }
                          className="flex-1 text-left min-h-[40px]"
                        >
                          <p className="text-sm font-semibold text-foreground">{col.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {col.resourceIds.length} items{selected ? " · Filtering saved list" : ""}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeCollectionId === col.id) setActiveCollectionId(null);
                            deleteSavedCollection(col.id);
                          }}
                          aria-label="Delete collection"
                          className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
              <BookMarked className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>Saved items are shortcuts. Download direct files to read them offline.</span>
            </p>
          </div>
        )}

        {activeTab === "downloads" && (
          <div className="space-y-5">
            {/* Storage Readout */}
            <section className="rounded-md bg-secondary/65 border border-border px-4 py-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-foreground">On this device</p>
                  <p className="text-[11px] text-muted-foreground">
                    {availableFiles.length}{" "}
                    {availableFiles.length === 1 ? "file" : "files"} available offline
                  </p>
                </div>
                <span className="text-lg font-bold tabular-nums text-foreground">
                  {formatBytes(totalBytes)}
                </span>
              </div>
              <div className="h-[5px] w-full rounded-full bg-border/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((totalBytes / (50 * 1024 * 1024)) * 100))}%`,
                  }}
                />
              </div>
              <Link
                to="/hub"
                className="flex items-center justify-between rounded-md border border-border bg-card px-3.5 py-2.5 min-h-[42px] text-xs font-semibold text-primary hover:border-primary/40 transition-colors"
              >
                <span>Manage storage &amp; cache in Settings</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </section>

            {/* Available Offline */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-bold text-foreground">Available offline</h2>
                <span className="text-[11px] text-muted-foreground">
                  {availableFiles.length} {availableFiles.length === 1 ? "file" : "files"}
                </span>
              </div>
              {availableFiles.length > 0 ? (
                <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                  {availableFiles.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 px-3.5 py-3 min-h-[58px]"
                    >
                      <button
                        type="button"
                        onClick={() => void handleOpenOffline(item)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {item.subjectName} · {formatBytes(item.sizeBytes)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeOfflineDownload(item.id)}
                        aria-label="Remove offline file"
                        className="p-2 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                  No direct files cached offline yet.
                </div>
              )}
            </section>

            {/* Activity / External / Failed */}
            {activityFiles.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-[14px] font-bold text-foreground">
                  Download activity &amp; online-only
                </h2>
                <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                  {activityFiles.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.status === "downloading"
                            ? "Downloading..."
                            : item.status === "external_only"
                              ? "Online only · External Google Drive host"
                              : item.errorMessage || "Failed. Tap retry"}
                        </p>
                      </div>
                      {item.status === "failed" ? (
                        <button
                          type="button"
                          onClick={() => void downloadResourceOffline(item)}
                          aria-label="Retry download"
                          className="p-2 text-primary"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void openExternalUrl(item.fileUrl)}
                          aria-label="Open source online"
                          className="p-2 text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground leading-relaxed">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>Some externally hosted Google slides/PDFs support online viewing only.</span>
            </p>
          </div>
        )}

        {activeTab === "recent" && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[14px] font-bold text-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Recently opened subjects
              </h2>
              {recents.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSubjects}
                  className="inline-flex items-center rounded-full border border-border bg-card px-3 min-h-[34px] text-xs font-semibold text-muted-foreground hover:text-destructive hover:border-destructive/40 transition-colors"
                >
                  Clear history
                </button>
              )}
            </div>

            {recents.length > 0 ? (
              <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
                {recents.map((item) => (
                  <Link
                    key={item.id}
                    to={`/subject/${item.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 min-h-[56px] hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{item.code}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No recent subjects yet.
              </div>
            )}
          </section>
        )}
      </main>

      <Dialog open={newColOpen} onOpenChange={setNewColOpen}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Name the collection for your saved resources.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">New collection</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateCollection} className="space-y-4 pt-2">
            <Input
              required
              autoFocus
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g. CIE-3 Revision"
              className="h-10 rounded-md bg-card"
            />
            <Button type="submit" className="w-full h-10 rounded-md font-semibold">
              Create
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assignResource)} onOpenChange={(o) => !o && setAssignResource(null)}>
        <DialogContent className="sm:max-w-sm rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Choose a collection for this resource.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">Add to collection</DialogTitle>
          </DialogHeader>
          {collections.length > 0 && assignResource ? (
            <div className="divide-y divide-border rounded-md border border-border bg-card overflow-hidden">
              {collections.map((col) => {
                const inCol = col.resourceIds.includes(String(assignResource.id));
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => toggleResourceInCollection(col.id, String(assignResource.id))}
                    className="w-full flex items-center justify-between px-4 py-3 min-h-[48px] text-left hover:bg-muted/50"
                  >
                    <span className="text-sm font-medium">{col.name}</span>
                    {inCol && <Check className="h-4 w-4 text-primary" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-muted-foreground">No collections created yet.</p>
              <Button
                type="button"
                onClick={() => {
                  setAssignResource(null);
                  setNewColOpen(true);
                }}
                className="w-full h-10 rounded-md font-semibold"
              >
                Create collection
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DocumentReaderModal
        file={offlineReaderFile}
        subjectName={offlineReaderFile?.subjectName || "Offline Download"}
        saved={
          offlineReaderFile
            ? savedResources.some((r) => String(r.id) === String(offlineReaderFile.id))
            : false
        }
        onClose={handleCloseOfflineReader}
        onToggleSave={() => {
          if (!offlineReaderFile) return;
          const match = downloads.find((d) => String(d.id) === String(offlineReaderFile.id));
          if (match) {
            toggleSavedResource({
              id: match.id,
              title: match.title,
              fileUrl: match.fileUrl,
              type: match.type,
              unit: match.unit,
              subjectId: match.subjectId,
              subjectName: match.subjectName,
            });
          }
        }}
        onDownload={handleCloseOfflineReader}
        onShare={() => {
          if (!offlineReaderFile) return;
          const match = downloads.find((d) => String(d.id) === String(offlineReaderFile.id));
          if (match) {
            void openExternalUrl(match.fileUrl);
          }
        }}
      />

      <Footer />
    </div>
  );
}
