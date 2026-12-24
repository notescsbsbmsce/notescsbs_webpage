import type { SubjectMode } from "@/lib/public-rest";

export const APP_LIBRARY_EVENT = "notescsbs:app-library-changed";

const SAVED_SUBJECTS_KEY = "notescsbs_saved_subjects_v1";
const SAVED_RESOURCES_KEY = "notescsbs_saved_resources_v1";
const SAVED_COLLECTIONS_KEY = "notescsbs_saved_collections_v1";
const RECENT_SUBJECTS_KEY = "notescsbs_recent_subjects_v1";
const MAX_RECENTS = 8;

export interface SavedCollection {
  id: string;
  name: string;
  resourceIds: string[];
  createdAt: number;
}

export interface SavedSubject {
  id: number;
  name: string;
  code: string;
  semesterId: number;
  mode: SubjectMode;
  savedAt: number;
}

export interface SavedResource {
  id: string;
  title: string;
  fileUrl: string;
  type: string;
  unit?: string;
  subjectId: number;
  subjectName: string;
  savedAt: number;
}

export interface RecentSubject {
  id: number;
  name: string;
  code: string;
  semesterId: number;
  mode: SubjectMode;
  visitedAt: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(APP_LIBRARY_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function getSavedSubjects(): SavedSubject[] {
  return readJson<SavedSubject[]>(SAVED_SUBJECTS_KEY, []);
}

export function isSubjectSaved(subjectId: number): boolean {
  return getSavedSubjects().some((s) => s.id === subjectId);
}

export function toggleSavedSubject(item: Omit<SavedSubject, "savedAt">): boolean {
  const list = getSavedSubjects();
  const exists = list.some((s) => s.id === item.id);
  const next = exists
    ? list.filter((s) => s.id !== item.id)
    : [{ ...item, savedAt: Date.now() }, ...list];
  writeJson(SAVED_SUBJECTS_KEY, next);
  return !exists;
}

export function getSavedResources(): SavedResource[] {
  return readJson<SavedResource[]>(SAVED_RESOURCES_KEY, []);
}

export function isResourceSaved(resourceId: string): boolean {
  return getSavedResources().some((r) => String(r.id) === String(resourceId));
}

export function toggleSavedResource(item: Omit<SavedResource, "savedAt">): boolean {
  const list = getSavedResources();
  const idStr = String(item.id);
  const exists = list.some((r) => String(r.id) === idStr);
  const next = exists
    ? list.filter((r) => String(r.id) !== idStr)
    : [{ ...item, id: idStr, savedAt: Date.now() }, ...list];
  writeJson(SAVED_RESOURCES_KEY, next);
  return !exists;
}

export function getRecentSubjects(): RecentSubject[] {
  return readJson<RecentSubject[]>(RECENT_SUBJECTS_KEY, []);
}

export function recordRecentSubject(item: Omit<RecentSubject, "visitedAt">): void {
  const list = getRecentSubjects().filter((r) => r.id !== item.id);
  const next = [{ ...item, visitedAt: Date.now() }, ...list].slice(0, MAX_RECENTS);
  writeJson(RECENT_SUBJECTS_KEY, next);
}

export function clearRecentSubjects(): void {
  writeJson(RECENT_SUBJECTS_KEY, []);
}

export function getTotalSavedCount(): number {
  return getSavedSubjects().length + getSavedResources().length;
}

export function getSavedCollections(): SavedCollection[] {
  return readJson<SavedCollection[]>(SAVED_COLLECTIONS_KEY, []);
}

export function createSavedCollection(name: string): SavedCollection | null {
  const clean = name.trim();
  if (!clean) return null;
  const list = getSavedCollections();
  const nextItem: SavedCollection = {
    id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: clean,
    resourceIds: [],
    createdAt: Date.now(),
  };
  writeJson(SAVED_COLLECTIONS_KEY, [nextItem, ...list]);
  return nextItem;
}

export function deleteSavedCollection(id: string): void {
  writeJson(
    SAVED_COLLECTIONS_KEY,
    getSavedCollections().filter((c) => c.id !== id)
  );
}

export function toggleResourceInCollection(collectionId: string, resourceId: string): void {
  const rid = String(resourceId);
  const next = getSavedCollections().map((c) => {
    if (c.id !== collectionId) return c;
    const has = c.resourceIds.includes(rid);
    return {
      ...c,
      resourceIds: has
        ? c.resourceIds.filter((x) => x !== rid)
        : [...c.resourceIds, rid],
    };
  });
  writeJson(SAVED_COLLECTIONS_KEY, next);
}
