import { getPersistentItem, setPersistentItem } from "@/lib/native-prefs";

export type StudyFocusMode = "regular" | "exam" | "lab";
export type AccentThemeKey = "cobalt" | "emerald" | "amber" | "violet";

export const APP_PROFILE_EVENT = "notescsbs:app-profile-changed";

const PROFILE_KEY = "notescsbs_student_profile_v1";
const LAST_FILE_KEY = "notescsbs_last_opened_file_v1";
const PROGRESS_KEY = "notescsbs_subject_progress_v1";
const QUICK_NOTES_KEY = "notescsbs_subject_notes_v1";

export interface ExamCountdown {
  label: string;
  date: string; // YYYY-MM-DD
}

export interface StudentProfile {
  name: string;
  activeSemesterId: number | null;
  activeSemesterOrder: number | null;
  activeSemesterName: string;
  studyFocus: StudyFocusMode;
  accentColor: AccentThemeKey;
  snowEnabled: boolean;
  examCountdown: ExamCountdown | null;
  onboardingDone: boolean;
  alertTopics: {
    notes: boolean;
    labs: boolean;
    notices: boolean;
  };
}

export interface LastOpenedFile {
  id: string;
  url: string;
  title: string;
  type: string;
  unit?: string;
  subjectId: number;
  subjectName: string;
  subjectCode: string;
  openedAt: number;
}

const ACCENT_PALETTES: Record<AccentThemeKey, { light: string; dark: string; label: string; swatch: string }> = {
  cobalt: {
    light: "221 83% 53%",
    dark: "217 91% 60%",
    label: "Cobalt",
    swatch: "#2563eb",
  },
  emerald: {
    light: "158 64% 38%",
    dark: "158 64% 52%",
    label: "Emerald",
    swatch: "#10b981",
  },
  amber: {
    light: "32 95% 44%",
    dark: "38 92% 58%",
    label: "Amber",
    swatch: "#f59e0b",
  },
  violet: {
    light: "262 83% 58%",
    dark: "263 90% 68%",
    label: "Violet",
    swatch: "#8b5cf6",
  },
};

export const ACCENT_OPTIONS = (Object.keys(ACCENT_PALETTES) as AccentThemeKey[]).map((key) => ({
  key,
  label: ACCENT_PALETTES[key].label,
  swatch: ACCENT_PALETTES[key].swatch,
}));

export function applyAccentColor(accent: AccentThemeKey): void {
  if (typeof document === "undefined") return;
  const palette = ACCENT_PALETTES[accent] || ACCENT_PALETTES.cobalt;
  const isDark = document.documentElement.classList.contains("dark");
  document.documentElement.style.setProperty("--primary", isDark ? palette.dark : palette.light);
}

const DEFAULT_PROFILE: StudentProfile = {
  name: "",
  activeSemesterId: null,
  activeSemesterOrder: null,
  activeSemesterName: "",
  studyFocus: "regular",
  accentColor: "cobalt",
  snowEnabled: true,
  examCountdown: null,
  onboardingDone: false,
  alertTopics: {
    notes: true,
    labs: true,
    notices: true,
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = getPersistentItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    setPersistentItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(APP_PROFILE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getStudentProfile(): StudentProfile {
  const stored = readStorage<Partial<StudentProfile>>(PROFILE_KEY, {});
  return {
    ...DEFAULT_PROFILE,
    ...stored,
    alertTopics: {
      ...DEFAULT_PROFILE.alertTopics,
      ...(stored.alertTopics || {}),
    },
  };
}

export function updateStudentProfile(patch: Partial<StudentProfile>): StudentProfile {
  const current = getStudentProfile();
  const next: StudentProfile = {
    ...current,
    ...patch,
    alertTopics: {
      ...current.alertTopics,
      ...(patch.alertTopics || {}),
    },
  };
  writeStorage(PROFILE_KEY, next);
  if (patch.accentColor) {
    applyAccentColor(next.accentColor);
  }
  return next;
}

export function getLastOpenedFile(): LastOpenedFile | null {
  return readStorage<LastOpenedFile | null>(LAST_FILE_KEY, null);
}

export function recordLastOpenedFile(file: Omit<LastOpenedFile, "openedAt">): void {
  writeStorage(LAST_FILE_KEY, {
    ...file,
    openedAt: Date.now(),
  } satisfies LastOpenedFile);
}

export function getAllSubjectProgress(): Record<string, string[]> {
  return readStorage<Record<string, string[]>>(PROGRESS_KEY, {});
}

export function getCompletedResourceIds(subjectId: number): string[] {
  const map = getAllSubjectProgress();
  return map[String(subjectId)] || [];
}

export function isResourceCompleted(subjectId: number, resourceKey: string): boolean {
  return getCompletedResourceIds(subjectId).includes(String(resourceKey));
}

export function toggleResourceCompleted(subjectId: number, resourceKey: string): boolean {
  const map = getAllSubjectProgress();
  const key = String(subjectId);
  const resId = String(resourceKey);
  const existing = map[key] || [];
  const has = existing.includes(resId);
  const nextList = has ? existing.filter((x) => x !== resId) : [...existing, resId];
  writeStorage(PROGRESS_KEY, {
    ...map,
    [key]: nextList,
  });
  return !has;
}

export function getSubjectQuickNote(subjectId: number): string {
  const map = readStorage<Record<string, string>>(QUICK_NOTES_KEY, {});
  return map[String(subjectId)] || "";
}

export function saveSubjectQuickNote(subjectId: number, note: string): void {
  const map = readStorage<Record<string, string>>(QUICK_NOTES_KEY, {});
  const next = { ...map };
  const clean = note.trim();
  if (clean) {
    next[String(subjectId)] = note;
  } else {
    delete next[String(subjectId)];
  }
  writeStorage(QUICK_NOTES_KEY, next);
}

export function getStudyFocusLabel(focus: StudyFocusMode): string {
  switch (focus) {
    case "exam":
      return "CIE / Exam Prep";
    case "lab":
      return "Lab Practicals";
    default:
      return "Regular Study";
  }
}

export function getExamCountdownDays(countdown: ExamCountdown | null): number | null {
  if (!countdown?.date) return null;
  const target = new Date(`${countdown.date}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays;
}
