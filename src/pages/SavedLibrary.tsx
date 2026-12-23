import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  APP_LIBRARY_EVENT,
  clearRecentSubjects,
  getRecentSubjects,
  getSavedResources,
  getSavedSubjects,
  toggleSavedResource,
  toggleSavedSubject,
  type RecentSubject,
  type SavedResource,
  type SavedSubject,
} from "@/lib/app-bookmarks";
import { APP_PROFILE_EVENT, getAllSubjectProgress } from "@/lib/app-profile";
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Clock,
  FileText,
  Trash2,
} from "@/components/icons";

export default function SavedLibrary() {
  const navigate = useNavigate();
  const [savedSubjects, setSavedSubjects] = useState<SavedSubject[]>(() => getSavedSubjects());
  const [savedResources, setSavedResources] = useState<SavedResource[]>(() => getSavedResources());
  const [recents, setRecents] = useState<RecentSubject[]>(() => getRecentSubjects());
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>(() =>
    getAllSubjectProgress()
  );

  useEffect(() => {
    const sync = () => {
      setSavedSubjects(getSavedSubjects());
      setSavedResources(getSavedResources());
      setRecents(getRecentSubjects());
      setProgressMap(getAllSubjectProgress());
    };
    window.addEventListener(APP_LIBRARY_EVENT, sync);
    window.addEventListener(APP_PROFILE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(APP_LIBRARY_EVENT, sync);
      window.removeEventListener(APP_PROFILE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isEmpty = savedSubjects.length === 0 && savedResources.length === 0 && recents.length === 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Saved Library · NOTESCSBS"
        description="Your pinned subjects, saved notes, and recently viewed CSBS resources."
        canonicalPath="/saved"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 pt-6 pb-24 max-w-4xl space-y-8">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
            Personal Study Shelf
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
            Saved &amp; Recent
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Bookmark subjects and notes for instant 1-tap access during exam prep.
          </p>
        </div>

        {isEmpty ? (
          <div className="p-10 rounded-3xl border border-dashed border-border bg-card/50 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <BookMarked className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Nothing saved yet</h2>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                Open any semester or subject and tap the bookmark icon to pin subjects or study PDFs here.
              </p>
            </div>
            <Button onClick={() => navigate("/")} className="rounded-xl font-bold">
              Browse Semesters
            </Button>
          </div>
        ) : (
          <>
            {/* Saved Subjects */}
            {savedSubjects.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                    <BookMarked className="h-4 w-4 text-primary" />
                    Pinned Subjects ({savedSubjects.length})
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedSubjects.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between gap-3 shadow-sm"
                    >
                      <Link to={`/subject/${sub.id}`} className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-primary">
                            {sub.code}
                          </span>
                          {(progressMap[String(sub.id)]?.length ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                              <CheckCircle2 className="h-3 w-3" />
                              {progressMap[String(sub.id)].length} studied
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-base truncate">{sub.name}</h3>
                      </Link>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleSavedSubject(sub)}
                          aria-label="Remove saved subject"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => navigate(`/subject/${sub.id}`)}
                          aria-label="Open subject"
                          className="rounded-xl"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Saved Resources */}
            {savedResources.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Saved Notes &amp; Papers ({savedResources.length})
                </h2>
                <div className="space-y-2.5">
                  {savedResources.map((res) => (
                    <div
                      key={res.id}
                      className="p-4 rounded-2xl bg-card border border-border flex items-center justify-between gap-3 shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/subject/${res.subjectId}?section=${
                              res.type === "lab"
                                ? "lab"
                                : res.type === "book"
                                  ? "books"
                                  : ["cie1", "cie2", "cie3", "see"].includes(res.type)
                                    ? "pyq"
                                    : "notes"
                            }&resource=${encodeURIComponent(res.id)}`
                          )
                        }
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-[9px] uppercase">
                            {res.type}
                          </Badge>
                          <span className="text-[11px] text-muted-foreground truncate">
                            {res.subjectName}
                          </span>
                        </div>
                        <p className="font-bold text-sm truncate">{res.title}</p>
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleSavedResource(res)}
                        aria-label="Remove saved resource"
                        className="text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recently Viewed */}
            {recents.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    Recently Viewed
                  </h2>
                  <button
                    type="button"
                    onClick={clearRecentSubjects}
                    className="text-xs font-bold text-muted-foreground hover:text-destructive"
                  >
                    Clear History
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recents.map((item) => (
                    <Link
                      key={item.id}
                      to={`/subject/${item.id}`}
                      className="p-4 rounded-2xl bg-card/70 border border-border flex items-center justify-between gap-3 hover:border-primary/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          {item.code}
                        </span>
                        <h3 className="font-bold text-sm truncate mt-0.5">{item.name}</h3>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
