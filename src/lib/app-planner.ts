import { getPersistentItem, setPersistentItem } from "@/lib/native-prefs";

export const APP_PLANNER_EVENT = "notescsbs:app-planner-changed";

const PLANNER_TASKS_KEY = "notescsbs_planner_tasks_v1";

export type PlannerTaskKind = "notes" | "pyq" | "revise" | "custom";

export interface PlannerTask {
  id: string;
  dedupeKey?: string;
  title: string;
  subjectId?: number;
  subjectName?: string;
  unit?: string;
  dueDate: string; // YYYY-MM-DD
  reminderTime?: string; // HH:MM (24h, optional)
  kind: PlannerTaskKind;
  completed: boolean;
  linkedRoute?: string;
  createdAt: number;
}

export interface ExamChecklistRequest {
  subjectId: number;
  subjectName: string;
  examType: "CIE 1" | "CIE 2" | "CIE 3" | "SEE";
  units: string[]; // e.g. ["Unit 4", "Unit 5"]
  includeNotes: boolean;
  includePyqs: boolean;
  includeRevise: boolean;
  targetDate: string; // YYYY-MM-DD
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readTasks(): PlannerTask[] {
  try {
    const raw = getPersistentItem(PLANNER_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PlannerTask[]) : [];
  } catch {
    return [];
  }
}

function writeTasks(tasks: PlannerTask[]): void {
  try {
    setPersistentItem(PLANNER_TASKS_KEY, JSON.stringify(tasks));
    window.dispatchEvent(new CustomEvent(APP_PLANNER_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getPlannerTasks(): PlannerTask[] {
  return readTasks().sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return a.createdAt - b.createdAt;
  });
}

export function addPlannerTask(
  input: Omit<PlannerTask, "id" | "createdAt" | "completed">
): PlannerTask {
  const tasks = readTasks();
  const task: PlannerTask = {
    ...input,
    id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    completed: false,
    createdAt: Date.now(),
  };
  writeTasks([...tasks, task]);
  return task;
}

export function togglePlannerTask(id: string): void {
  const next = readTasks().map((t) =>
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  writeTasks(next);
}

export function updatePlannerTask(
  id: string,
  patch: Partial<Pick<PlannerTask, "title" | "dueDate" | "reminderTime" | "subjectName">>
): void {
  const next = readTasks().map((t) => (t.id === id ? { ...t, ...patch } : t));
  writeTasks(next);
}

export function deletePlannerTask(id: string): void {
  writeTasks(readTasks().filter((t) => t.id !== id));
}

/**
 * Deterministic, deduplicated exam study checklist generator (zero AI required).
 * Uses user-selected exam type, units, and task categories; skips any task whose
 * dedupeKey already exists so re-submitting never creates duplicates.
 */
export function generateExamChecklistTasks(req: ExamChecklistRequest): {
  added: number;
  skipped: number;
} {
  const existing = readTasks();
  const existingKeys = new Set(existing.map((t) => t.dedupeKey).filter(Boolean));
  const candidates: PlannerTask[] = [];
  const examSlug = req.examType.toLowerCase().replace(/\s+/g, "");

  for (const unit of req.units) {
    const unitNum = unit.replace(/\D+/g, "");
    const unitRoute = `/subject/${req.subjectId}?section=notes${unitNum ? `&unit=${unitNum}` : ""}`;

    if (req.includeNotes) {
      const dedupeKey = `${req.subjectId}:${examSlug}:${unit}:notes`;
      if (!existingKeys.has(dedupeKey)) {
        candidates.push({
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          dedupeKey,
          title: `Read ${unit} notes`,
          subjectId: req.subjectId,
          subjectName: req.subjectName,
          unit,
          dueDate: req.targetDate,
          kind: "notes",
          completed: false,
          linkedRoute: unitRoute,
          createdAt: Date.now() + candidates.length,
        });
      }
    }

    if (req.includeRevise) {
      const dedupeKey = `${req.subjectId}:${examSlug}:${unit}:revise`;
      if (!existingKeys.has(dedupeKey)) {
        candidates.push({
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          dedupeKey,
          title: `Revise ${unit} weak topics`,
          subjectId: req.subjectId,
          subjectName: req.subjectName,
          unit,
          dueDate: req.targetDate,
          kind: "revise",
          completed: false,
          linkedRoute: unitRoute,
          createdAt: Date.now() + candidates.length,
        });
      }
    }
  }

  if (req.includePyqs) {
    const dedupeKey = `${req.subjectId}:${examSlug}:pyq`;
    if (!existingKeys.has(dedupeKey)) {
      candidates.push({
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        dedupeKey,
        title: `Attempt ${req.examType} past paper`,
        subjectId: req.subjectId,
        subjectName: req.subjectName,
        dueDate: req.targetDate,
        kind: "pyq",
        completed: false,
        linkedRoute: `/subject/${req.subjectId}?section=pyq`,
        createdAt: Date.now() + candidates.length,
      });
    }
  }

  const totalRequested =
    req.units.length * (Number(req.includeNotes) + Number(req.includeRevise)) +
    Number(req.includePyqs);

  if (candidates.length > 0) {
    writeTasks([...existing, ...candidates]);
  }

  return {
    added: candidates.length,
    skipped: Math.max(0, totalRequested - candidates.length),
  };
}

export function getNextUpcomingTask(): PlannerTask | null {
  const today = formatIsoDate(new Date());
  const list = getPlannerTasks().filter((t) => !t.completed && t.dueDate >= today);
  return list[0] || null;
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
