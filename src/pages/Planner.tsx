import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent, DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  APP_PLANNER_EVENT,
  addPlannerTask,
  deletePlannerTask,
  formatIsoDate,
  getPlannerTasks,
  togglePlannerTask,
  updatePlannerTask,
  type PlannerTask,
} from "@/lib/app-planner";
import { requestAndRegisterNotifications } from "@/lib/push-notifications";
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Plus,
  Trash2,
} from "@/components/icons";

function getWeekDays(anchor: Date): { iso: string; dayShort: string; dayNum: number }[] {
  const start = new Date(anchor);
  const diffToMon = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - diffToMon);
  return Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(start);
    d.setDate(start.getDate() + idx);
    return {
      iso: formatIsoDate(d),
      dayShort: d.toLocaleDateString("en-GB", { weekday: "narrow" }).toUpperCase(),
      dayNum: d.getDate(),
    };
  });
}

function formatDayHeading(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
}

function formatTaskBadge(iso: string): { day: string; month: string } {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day: "--", month: "" };
  return {
    day: String(d.getDate()).padStart(2, "0"),
    month: d.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
  };
}

/**
 * Screen 11 - Study Planner.
 * Local-first tasks, 7-day calendar strip, progress bar, personal reminders.
 * Notification permission is requested ONLY when the user opts into a reminder.
 */
export default function Planner() {
  const { toast } = useToast();
  const [tasks, setTasks] = useState<PlannerTask[]>(() => getPlannerTasks());
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => formatIsoDate(new Date()));
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);

  const [titleInput, setTitleInput] = useState("");
  const [subjectInput, setSubjectInput] = useState("");
  const [dueInput, setDueInput] = useState(selectedDate);
  const [timeInput, setTimeInput] = useState("");

  useEffect(() => {
    const sync = () => setTasks(getPlannerTasks());
    window.addEventListener(APP_PLANNER_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(APP_PLANNER_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);
  const monthLabel = weekAnchor.toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === selectedDate),
    [tasks, selectedDate]
  );

  const completedToday = dayTasks.filter((t) => t.completed).length;
  const pct =
    dayTasks.length > 0 ? Math.round((completedToday / dayTasks.length) * 100) : 0;

  const upcomingTasks = useMemo(() => {
    return tasks.filter((t) => !t.completed && t.dueDate > selectedDate).slice(0, 5);
  }, [tasks, selectedDate]);

  const openAddSheet = () => {
    setEditingTask(null);
    setTitleInput("");
    setSubjectInput("");
    setDueInput(selectedDate);
    setTimeInput("");
    setSheetOpen(true);
  };

  const openEditSheet = (task: PlannerTask) => {
    setEditingTask(task);
    setTitleInput(task.title);
    setSubjectInput(task.subjectName || "");
    setDueInput(task.dueDate);
    setTimeInput(task.reminderTime || "");
    setSheetOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleInput.trim();
    if (!cleanTitle) return;

    if (editingTask) {
      updatePlannerTask(editingTask.id, {
        title: cleanTitle,
        subjectName: subjectInput.trim() || undefined,
        dueDate: dueInput || selectedDate,
        reminderTime: timeInput || undefined,
      });
      toast({ title: "Task updated" });
    } else {
      addPlannerTask({
        title: cleanTitle,
        subjectName: subjectInput.trim() || undefined,
        dueDate: dueInput || selectedDate,
        reminderTime: timeInput || undefined,
        kind: "custom",
      });
      toast({ title: "Task added to planner" });
    }

    // Request notification permission strictly when user sets an explicit reminder time
    if (timeInput) {
      await requestAndRegisterNotifications().catch(() => undefined);
    }

    setSelectedDate(dueInput || selectedDate);
    setSheetOpen(false);
  };

  const shiftWeek = (days: number) => {
    const next = new Date(weekAnchor);
    next.setDate(next.getDate() + days);
    setWeekAnchor(next);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <SEOHead
        title="Study Planner · NOTESCSBS"
        description="Track personal study tasks, exam preparation checklists, and reminders."
        canonicalPath="/planner"
      />
      <Header />

      <main className="flex-1 mx-auto w-full max-w-2xl md:max-w-4xl lg:max-w-5xl px-4 sm:px-6 lg:px-8 pt-5 pb-24 space-y-6">
        {/* Heading */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              Study calendar
            </p>
            <h1 className="text-[28px] font-bold tracking-tight leading-tight mt-0.5">
              Planner
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Track personal tasks and exam preparation.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddSheet}
            aria-label="Add study task"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-foreground hover:border-primary/40 mt-2 shrink-0"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* 7-Day Calendar Strip */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftWeek(-7)}
                aria-label="Previous week"
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftWeek(7)}
                aria-label="Next week"
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => {
              const selected = day.iso === selectedDate;
              const hasTask = tasks.some((t) => t.dueDate === day.iso && !t.completed);
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => setSelectedDate(day.iso)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-md border py-2.5 min-h-[58px] transition-colors ${
                    selected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border hover:border-primary/40"
                  }`}
                >
                  <span
                    className={`text-[10px] font-medium ${
                      selected ? "opacity-80" : "text-muted-foreground"
                    }`}
                  >
                    {day.dayShort}
                  </span>
                  <span className="text-sm font-bold tabular-nums leading-none">
                    {day.dayNum}
                  </span>
                  <span
                    className={`h-1 w-1 rounded-full ${
                      hasTask
                        ? selected
                          ? "bg-primary-foreground"
                          : "bg-primary"
                        : "bg-transparent"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Progress Bar */}
        <section className="rounded-md bg-secondary/65 border border-border px-4 py-3.5 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-foreground">Selected day&apos;s tasks</p>
              <p className="text-[11px] text-muted-foreground">
                {completedToday} of {dayTasks.length} completed
              </p>
            </div>
            <span className="text-lg font-bold tabular-nums text-foreground">{pct}%</span>
          </div>
          <div className="h-[5px] w-full rounded-full bg-border/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </section>

        {/* Day Task List */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-foreground">
              {formatDayHeading(selectedDate)}
            </h2>
            <button
              type="button"
              onClick={openAddSheet}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/12 px-3 min-h-[38px] text-xs font-semibold text-primary hover:bg-primary/20 active:scale-[0.985] transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add task</span>
            </button>
          </div>

          {dayTasks.length > 0 ? (
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {dayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 px-3.5 py-3 min-h-[58px]"
                >
                  <button
                    type="button"
                    onClick={() => togglePlannerTask(task.id)}
                    aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      task.completed
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border bg-background"
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    {task.linkedRoute ? (
                      <Link
                        to={task.linkedRoute}
                        className={`block text-sm font-semibold truncate hover:underline ${
                          task.completed
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditSheet(task)}
                        className={`block text-left text-sm font-semibold truncate w-full ${
                          task.completed
                            ? "line-through text-muted-foreground"
                            : "text-foreground"
                        }`}
                      >
                        {task.title}
                      </button>
                    )}
                    <p className="text-[11px] text-muted-foreground truncate">
                      {task.subjectName || "Personal task"}
                      {task.reminderTime ? ` · ${task.reminderTime}` : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deletePlannerTask(task.id)}
                    aria-label="Delete task"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-muted"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-dashed border-border bg-card p-6 text-center space-y-3">
              <Calendar className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground">
                No tasks scheduled for this day. Build a checklist from any subject&apos;s PYQs tab or add your own task.
              </p>
              <Button
                type="button"
                variant="tonal"
                onClick={openAddSheet}
                className="h-10 rounded-md px-4 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create study task</span>
              </Button>
            </div>
          )}
        </section>

        {/* Upcoming Reminders */}
        {upcomingTasks.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="text-[15px] font-bold text-foreground">Upcoming</h2>
            <div className="rounded-md border border-border bg-card divide-y divide-border overflow-hidden">
              {upcomingTasks.map((task) => {
                const badge = formatTaskBadge(task.dueDate);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedDate(task.dueDate)}
                    className="w-full flex items-center gap-3.5 px-3.5 py-3 min-h-[58px] text-left hover:bg-muted/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded bg-secondary/70 leading-none">
                      <span className="text-sm font-bold tabular-nums">{badge.day}</span>
                      <span className="text-[9px] font-bold text-muted-foreground mt-0.5">
                        {badge.month}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        Personal reminder
                        {task.reminderTime ? ` · ${task.reminderTime}` : ""}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>Personal reminders are separate from official college notices.</span>
        </p>
      </main>

      {/* Add / Edit Task Dialog */}
      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="sm:max-w-md rounded-lg border border-border bg-background p-5">
          <DialogDescription className="sr-only">Set a task title, date and optional reminder.</DialogDescription>
          <DialogHeader className="text-left">
            <DialogTitle className="text-lg font-bold">
              {editingTask ? "Edit task" : "Add study task"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTask} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Title</label>
              <Input
                required
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="e.g. Revise Unit 4 notes"
                className="h-10 rounded-md bg-card"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Subject (optional)
              </label>
              <Input
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                placeholder="e.g. Computer Networks"
                className="h-10 rounded-md bg-card"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Date</label>
                <Input
                  type="date"
                  value={dueInput}
                  onChange={(e) => setDueInput(e.target.value)}
                  className="h-10 rounded-md bg-card"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Reminder (opt.)
                </label>
                <Input
                  type="time"
                  value={timeInput}
                  onChange={(e) => setTimeInput(e.target.value)}
                  className="h-10 rounded-md bg-card"
                />
              </div>
            </div>
            <Button type="submit" className="w-full h-11 rounded-md font-semibold">
              {editingTask ? "Save changes" : "Add task"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
}
