import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
} from "@/components/icons";
import { isExternalEmbedHost } from "@/lib/app-downloads";
import type { SubjectResource } from "./types";

interface SubjectBooksTabProps {
  books: SubjectResource[];
  onOpenBook: (res: SubjectResource) => void;
}

type BookFilter = "all" | "books" | "qb" | "syllabus";

/**
 * Screen 18 - Books & Question Banks.
 * Explicitly identifies external source links and separates Question Banks, Textbooks, and Syllabus.
 */
export function SubjectBooksTab({ books, onOpenBook }: SubjectBooksTabProps) {
  const [filter, setFilter] = useState<BookFilter>("all");

  const categorized = useMemo(() => {
    const qbs: SubjectResource[] = [];
    const syllabi: SubjectResource[] = [];
    const refs: SubjectResource[] = [];
    books.forEach((b) => {
      const t = b.title.toLowerCase();
      if (/question\s*bank|\bqb\b|important\s*q/i.test(t)) {
        qbs.push(b);
      } else if (/syllabus/i.test(t)) {
        syllabi.push(b);
      } else {
        refs.push(b);
      }
    });
    return { qbs, refs, syllabi };
  }, [books]);

  const renderGroup = (
    title: string,
    items: SubjectResource[],
    kind: "qb" | "book" | "syllabus"
  ) => {
    if (items.length === 0) return null;
    return (
      <section className="space-y-2">
        <h3 className="text-[14px] font-bold text-foreground px-0.5">{title}</h3>
        <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
          {items.map((item) => {
            const external = isExternalEmbedHost(item.file_url);
            return (
              <button
                key={item.id || item.file_url}
                type="button"
                onClick={() => onOpenBook(item)}
                className="w-full flex items-center gap-3 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50 transition-colors"
              >
                <span
                  style={
                    kind === "qb"
                      ? {
                          backgroundColor: "var(--tone-sand, #F5F1EA)",
                          color: "var(--tone-sand-ink, #6B4E16)",
                        }
                      : kind === "book"
                        ? {
                            backgroundColor: "var(--tone-slate, #EEF1F5)",
                            color: "var(--tone-slate-ink, #334155)",
                          }
                        : {
                            backgroundColor: "var(--tone-sage, #EAF2FE)",
                            color: "var(--tone-sage-ink, #1D4ED8)",
                          }
                  }
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded"
                >
                  {kind === "book" ? (
                    <BookOpen className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {kind === "qb"
                      ? "Question bank"
                      : kind === "syllabus"
                        ? "Syllabus"
                        : "Reference"}
                    {external ? " · External source" : ""}
                  </p>
                </div>
                {external ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary shrink-0">
                    <span>Source</span>
                    <ExternalLink className="h-3 w-3" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary/70 px-2.5 py-1 text-[11px] font-semibold text-foreground shrink-0">
                    <span>Open</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-hide">
        {(
          [
            { key: "all", label: "All" },
            { key: "books", label: "Books" },
            { key: "qb", label: "Question banks" },
            { key: "syllabus", label: "Syllabus" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-2 rounded-full text-xs font-semibold shrink-0 border min-h-[38px] transition-colors ${
              filter === tab.key
                ? "bg-primary/14 text-primary border-primary/35"
                : "bg-card text-muted-foreground border-border"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {books.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-8 text-center text-xs text-muted-foreground">
          No books, question banks, or syllabus files uploaded yet.
        </div>
      ) : (
        <div className="space-y-5">
          {(filter === "all" || filter === "qb") &&
            renderGroup("Question banks", categorized.qbs, "qb")}
          {(filter === "all" || filter === "books") &&
            renderGroup("Textbooks & references", categorized.refs, "book")}
          {(filter === "all" || filter === "syllabus") &&
            renderGroup("Syllabus", categorized.syllabi, "syllabus")}
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground leading-relaxed">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>External sources open safely; offline access depends on the file host.</span>
      </p>
    </div>
  );
}
