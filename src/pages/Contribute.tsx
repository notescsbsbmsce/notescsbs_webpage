import { Footer } from "@/components/Footer";
import { Header as WebsiteHeader } from "@/components/Header";
import { isAppCompanionMode as inCompanion } from "@/lib/app-mode";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  fetchPublicSemesters,
  fetchPublicSubjectsBySemester,
  isSafeHttpUrl,
  type Semester,
  type Subject,
} from "@/lib/public-rest";
import { getStudentProfile } from "@/lib/app-profile";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Upload,
} from "@/components/icons";

const PENDING_SUBMISSIONS_KEY = "notescsbs_pending_submissions_v1";

interface LocalSubmission {
  id: string;
  semesterName: string;
  subjectName: string;
  type: string;
  unit: string;
  title: string;
  link: string;
  createdAt: number;
}

function readPendingSubmissions(): LocalSubmission[] {
  try {
    const raw = localStorage.getItem(PENDING_SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalSubmission[]) : [];
  } catch {
    return [];
  }
}

/**
 * Screen 16 - Resource Contribution.
 * Validates inputs, requires sharing permission confirmation, keeps live DB
 * protected behind moderator review (pre-filled submission email + local pending status).
 */
export default function Contribute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const profile = getStudentProfile();

  const { data: semesters = [] } = useQuery<Semester[]>({
    queryKey: ["semesters"],
    queryFn: fetchPublicSemesters,
  });

  const [semesterId, setSemesterId] = useState<number>(profile.activeSemesterId || 0);
  const [subjectId, setSubjectId] = useState<number>(
    parseInt(searchParams.get("subject") || "0", 10) || 0
  );
  const [type, setType] = useState("notes");
  const [unit, setUnit] = useState(
    searchParams.get("unit") ? `Unit ${searchParams.get("unit")}` : "Unit 1"
  );
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [hasPermission, setHasPermission] = useState(false);
  const [submittedItem, setSubmittedItem] = useState<LocalSubmission | null>(null);
  const [recentPending, setRecentPending] = useState<LocalSubmission[]>(() =>
    readPendingSubmissions()
  );

  useEffect(() => {
    if (!semesterId && semesters.length > 0) {
      const preferred =
        semesters.find((s) => s.id === profile.activeSemesterId) ||
        semesters.find((s) => s.order === 5) ||
        semesters[0];
      if (preferred) setSemesterId(preferred.id);
    }
  }, [semesters, semesterId, profile.activeSemesterId]);

  const activeSem = useMemo(
    () => semesters.find((s) => s.id === semesterId) || null,
    [semesters, semesterId]
  );

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["subjects", activeSem?.id],
    queryFn: async () => {
      if (!activeSem) return [];
      return fetchPublicSubjectsBySemester(activeSem.id, activeSem.order);
    },
    enabled: Boolean(activeSem),
  });

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.id === subjectId)) {
      setSubjectId(subjects[0].id);
    }
  }, [subjects, subjectId]);

  const activeSub = subjects.find((s) => s.id === subjectId) || null;
  const isValidForm =
    Boolean(activeSem && activeSub && title.trim().length >= 3 && isSafeHttpUrl(link) && hasPermission);

  const buildSummary = (item: LocalSubmission) =>
    [
      `Semester: ${item.semesterName}`,
      `Subject: ${item.subjectName}`,
      `Type: ${item.type}`,
      item.unit ? `Unit: ${item.unit}` : null,
      `Title: ${item.title}`,
      `Link: ${item.link}`,
      `Permission confirmed: Yes`,
    ]
      .filter(Boolean)
      .join("\n");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidForm || !activeSem || !activeSub) return;

    const item: LocalSubmission = {
      id: `sub_${Date.now()}`,
      semesterName: activeSem.name,
      subjectName: `${activeSub.name} (${activeSub.code})`,
      type,
      unit: type === "notes" ? unit : "",
      title: title.trim(),
      link: link.trim(),
      createdAt: Date.now(),
    };

    const nextPending = [item, ...recentPending].slice(0, 10);
    setRecentPending(nextPending);
    try {
      localStorage.setItem(PENDING_SUBMISSIONS_KEY, JSON.stringify(nextPending));
    } catch {
      // ignore storage errors
    }

    setSubmittedItem(item);
    const subjectLine = encodeURIComponent(`[Contribute] ${activeSub.code} · ${item.title}`);
    const body = encodeURIComponent(
      `Hi NOTESCSBS Team,\n\nI would like to contribute a study resource for moderator review:\n\n${buildSummary(item)}\n\nThanks!`
    );
    window.location.href = `mailto:notescsbsbmsce@gmail.com?subject=${subjectLine}&body=${body}`;
    toast({
      title: "Ready for moderator review",
      description: "Your email app was opened with the verified resource details.",
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <SEOHead
        title="Contribute Resource · NOTESCSBS"
        description="Submit lecture notes, question papers, or lab guides for moderator review."
        canonicalPath="/contribute"
      />

      {inCompanion() ? (<header className="sticky top-0 z-40 border-b border-border bg-background pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-14 max-w-2xl items-center px-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 min-h-[44px] px-1 text-sm font-medium text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Submit resource</span>
          </button>
        </div>
      </header>) : <WebsiteHeader />}

      <main className="mx-auto max-w-2xl px-5 pt-5 pb-16 space-y-6">
        <div className="space-y-1">
          <h1 className="text-[28px] font-bold tracking-tight leading-tight">
            Contribute
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Share material that helps your classmates. A moderator reviews every submission before publishing.
          </p>
        </div>

        {submittedItem && (
          <div className="rounded-md border border-primary/30 bg-secondary/65 p-4 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground">Pending moderator review</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  &ldquo;{submittedItem.title}&rdquo; prepared for notescsbsbmsce@gmail.com.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(buildSummary(submittedItem));
                toast({ title: "Submission details copied" });
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3.5 min-h-[38px] text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy submission details</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Semester</label>
            <select
              value={semesterId}
              onChange={(e) => setSemesterId(Number(e.target.value))}
              className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
            >
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(Number(e.target.value))}
              className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
              >
                <option value="notes">Notes</option>
                <option value="lab">Lab</option>
                <option value="cie1">CIE 1 Paper</option>
                <option value="cie2">CIE 2 Paper</option>
                <option value="cie3">CIE 3 Paper</option>
                <option value="see">SEE Paper</option>
                <option value="book">Book / Question Bank</option>
              </select>
            </div>

            {type === "notes" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-11 rounded-md border border-border bg-card px-3 text-sm text-foreground"
                >
                  {["Unit 1", "Unit 2", "Unit 3", "Unit 4", "Unit 5"].map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Resource title</label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a clear title"
              className="h-11 rounded-md bg-card border-border text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Source link (Google Drive / PDF URL)
            </label>
            <div className="rounded-md border border-dashed border-primary/40 bg-secondary/45 p-4 space-y-2.5 text-center">
              <Upload className="h-5 w-5 text-primary mx-auto" />
              <p className="text-xs font-semibold text-foreground">
                Paste a shareable source link
              </p>
              <Input
                required
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="h-10 rounded-md bg-card border-border text-xs text-left"
              />
              <p className="text-[10px] text-muted-foreground">
                Only share material you have permission to share.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHasPermission((p) => !p)}
            className="w-full flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3.5 text-left min-h-[48px]"
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                hasPermission
                  ? "bg-primary border-primary text-primary-foreground"
                  : "border-border bg-background"
              }`}
            >
              {hasPermission && <Check className="h-3.5 w-3.5" />}
            </span>
            <span className="text-xs font-medium text-foreground">
              I have permission to share this resource.
            </span>
          </button>

          <Button
            type="submit"
            disabled={!isValidForm}
            className="w-full h-12 rounded-md text-sm font-semibold justify-between px-5"
          >
            <span>Submit for review</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            Publish occurs only after moderator verification.
          </p>
        </form>

        {recentPending.length > 0 && (
          <section className="space-y-2 pt-2 border-t border-border">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Your recent submissions
            </h2>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {recentPending.slice(0, 4).map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {item.subjectName} · Pending review
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
