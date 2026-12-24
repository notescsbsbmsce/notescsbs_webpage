import { getPersistentItem, setPersistentItem } from "@/lib/native-prefs";

export type StudyFocusMode = "regular" | "exam" | "lab";

export const APP_PROFILE_EVENT = "notescsbs:app-profile-changed";

const PROFILE_KEY = "notescsbs_student_profile_v1";
const LAST_FILE_KEY = "notescsbs_last_opened_file_v1";
const PROGRESS_KEY = "notescsbs_subject_progress_v1";
const UNIT_PROGRESS_KEY = "notescsbs_unit_progress_v1";
const READING_POS_KEY = "notescsbs_reading_positions_v1";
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

const DEFAULT_PROFILE: StudentProfile = {
  name: "",
  activeSemesterId: null,
  activeSemesterOrder: null,
  activeSemesterName: "",
  studyFocus: "regular",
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

/**
 * Manual unit-level completion tracking (never inferred simply from opening a file).
 */
export function getCompletedUnits(subjectId: number): string[] {
  const map = readStorage<Record<string, string[]>>(UNIT_PROGRESS_KEY, {});
  return map[String(subjectId)] || [];
}

export function isUnitCompleted(subjectId: number, unitLabel: string): boolean {
  return getCompletedUnits(subjectId).includes(unitLabel);
}

export function toggleUnitCompleted(subjectId: number, unitLabel: string): boolean {
  const map = readStorage<Record<string, string[]>>(UNIT_PROGRESS_KEY, {});
  const key = String(subjectId);
  const existing = map[key] || [];
  const has = existing.includes(unitLabel);
  const nextList = has ? existing.filter((u) => u !== unitLabel) : [...existing, unitLabel];
  writeStorage(UNIT_PROGRESS_KEY, {
    ...map,
    [key]: nextList,
  });
  return !has;
}

/**
 * Persists user-entered or supported viewer reading position per resource ID.
 */
export function getReadingPosition(resourceId: string): string {
  const map = readStorage<Record<string, string>>(READING_POS_KEY, {});
  return map[String(resourceId)] || "";
}

export function saveReadingPosition(resourceId: string, label: string): void {
  const map = readStorage<Record<string, string>>(READING_POS_KEY, {});
  const next = { ...map };
  const clean = label.trim();
  if (clean) {
    next[String(resourceId)] = clean;
  } else {
    delete next[String(resourceId)];
  }
  writeStorage(READING_POS_KEY, next);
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
