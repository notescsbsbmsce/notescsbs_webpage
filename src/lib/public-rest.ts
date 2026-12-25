import { getPersistentItem, removePersistentItem, setPersistentItem } from "@/lib/native-prefs";

/**
 * Lightweight zero-SDK client for public read-only catalog queries and public form writes.
 * Keeps @supabase/supabase-js (~172 kB) out of the critical public bundle while using
 * Vercel Edge CDN caching (/api/catalog) in production with automatic Supabase REST fallback.
 */

export function cleanUiDashes(text?: string | null): string {
  if (!text) return "";
  return text
    .replace(/(\d)[\u2013\u2014](\d)/g, "$1-$2")
    .replace(/\s*[\u2014\u2013]\s*/g, " · ");
}

function normalizeNotices(rows: NoticeRecord[]): NoticeRecord[] {
  return rows.map((row) => ({
    ...row,
    title: cleanUiDashes(row.title),
    description: row.description ? cleanUiDashes(row.description) : row.description,
  }));
}

function normalizeNotifications(rows: AppNotification[]): AppNotification[] {
  return rows.map((row) => ({
    ...row,
    title: cleanUiDashes(row.title),
    message: cleanUiDashes(row.message),
    sender_name: row.sender_name ? cleanUiDashes(row.sender_name) : row.sender_name,
  }));
}

export type SubjectMode = "theory" | "integrated" | "lab";

export interface Semester {
  id: number;
  name: string;
  order: number;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  semester_id: number;
  is_lab: boolean;
  subject_type?: SubjectMode | string;
}

export interface Resource {
  id: number;
  title: string;
  file_url: string;
  type: string;
  unit: string | null;
  year: number | null;
  subject_id: number;
  created_at: string;
}

export interface SubjectWithRelations extends Subject {
  semesters?: { name: string; order?: number } | null;
  resources?: Resource[];
}

export interface NoticeRecord {
  id: number;
  title: string;
  description: string | null;
  file_url: string | null;
  type: string;
  created_at: string;
}

export interface SemesterSyllabusRecord {
  id: number;
  semester_id: number;
  title: string;
  scheme: string | null;
  file_url: string;
  created_at: string;
}

export function isSyllabusResource(res: { type: string; title: string }): boolean {
  return res.type === "syllabus" || (res.type === "book" && /syllabus/i.test(res.title || ""));
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  category: "announcement" | "resource" | "exam" | "urgent" | string;
  target_url: string | null;
  subject_id: number | null;
  resource_id: number | null;
  sender_name: string | null;
  is_auto: boolean;
  created_at: string;
}

interface RestTarget {
  url: string;
  key: string;
}

function getTargets(): { primary: RestTarget; secondary: RestTarget | null } {
  const primaryUrl = (
    import.meta.env.VITE_SUPABASE_URL_OLD ||
    import.meta.env.VITE_SUPABASE_URL ||
    ""
  ).replace(/\/$/, "");
  const primaryKey =
    import.meta.env.VITE_SUPABASE_KEY_OLD ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    "";

  const secondaryUrl = (import.meta.env.VITE_SUPABASE_URL_NEW || "").replace(/\/$/, "");
  const secondaryKey = import.meta.env.VITE_SUPABASE_KEY_NEW || "";

  const hasSplit = Boolean(
    secondaryUrl && secondaryKey && secondaryUrl !== primaryUrl
  );

  return {
    primary: { url: primaryUrl, key: primaryKey },
    secondary: hasSplit ? { url: secondaryUrl, key: secondaryKey } : null,
  };
}

// ============================================================
// PURE SUBJECT & URL UTILITIES (ZERO SDK DEPENDENCY)
// ============================================================

export function normalizeSubjectMode(
  subject: Pick<Subject, "is_lab" | "subject_type">
): SubjectMode {
  if (
    subject.subject_type === "lab" ||
    subject.subject_type === "integrated" ||
    subject.subject_type === "theory"
  ) {
    return subject.subject_type;
  }
  if (subject.subject_type === "tutorial") {
    return "integrated";
  }
  return subject.is_lab ? "lab" : "theory";
}

export function getSubjectModeLabel(mode: SubjectMode): string {
  switch (mode) {
    case "lab":
      return "Lab Only";
    case "integrated":
      return "Integrated (Lab + Theory)";
    default:
      return "Theory";
  }
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function extractDriveFileId(url: string): string | null {
  if (!url) return null;

  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];

  const docMatch = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch) return docMatch[1];

  const slideMatch = url.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (slideMatch) return slideMatch[1];

  const sheetMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch) return sheetMatch[1];

  return null;
}

export function getCleanFileExtension(url: string): string {
  if (!url) return "";
  try {
    const pathname = new URL(url.trim()).pathname;
    const lastSeg = pathname.split("/").pop() || "";
    if (!lastSeg.includes(".")) return "";
    return (lastSeg.split(".").pop() || "").toLowerCase();
  } catch {
    const clean = url.split("?")[0].split("#")[0];
    const lastSeg = clean.split("/").pop() || "";
    if (!lastSeg.includes(".")) return "";
    return (lastSeg.split(".").pop() || "").toLowerCase();
  }
}

export function optimizeDriveUrl(url: string): string {
  const trimmed = url.trim();
  const fileId = extractDriveFileId(trimmed);
  if (!fileId) return trimmed;

  if (trimmed.includes("docs.google.com/presentation")) {
    return `https://docs.google.com/presentation/d/${fileId}/embed?start=false&loop=false&delayms=3000`;
  }
  if (trimmed.includes("docs.google.com/document")) {
    return `https://docs.google.com/document/d/${fileId}/preview`;
  }
  if (trimmed.includes("docs.google.com/spreadsheets")) {
    return `https://docs.google.com/spreadsheets/d/${fileId}/preview`;
  }
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function getDriveDownloadUrl(url: string): string {
  const trimmed = url.trim();
  const fileId = extractDriveFileId(trimmed);
  if (!fileId) return url;

  if (trimmed.includes("docs.google.com/presentation")) {
    return `https://docs.google.com/presentation/d/${fileId}/export/pptx`;
  }
  if (trimmed.includes("docs.google.com/document")) {
    return `https://docs.google.com/document/d/${fileId}/export?format=pdf`;
  }
  if (trimmed.includes("docs.google.com/spreadsheets")) {
    return `https://docs.google.com/spreadsheets/d/${fileId}/export?format=xlsx`;
  }
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

export function getDriveViewUrl(url: string): string {
  const fileId = extractDriveFileId(url);
  if (fileId) {
    return `https://drive.google.com/file/d/${fileId}/view`;
  }
  return url;
}

// ============================================================
// EDGE CDN + SUPABASE REST FETCHERS
// ============================================================

async function tryEdgeCatalog<T>(query: string): Promise<T | null> {
  if (import.meta.env.DEV) return null;
  try {
    const res = await fetch(`/api/catalog?${query}`, {
      headers: { Accept: "application/json" },
    });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) return null;
    const body = (await res.json()) as { data?: T };
    return body && "data" in body ? (body.data ?? null) : null;
  } catch {
    return null;
  }
}

async function fetchRest<T>(
  target: RestTarget,
  pathAndQuery: string,
  init?: RequestInit
): Promise<T> {
  if (!target.url || !target.key) {
    throw new Error("Supabase REST configuration missing");
  }
  const res = await fetch(`${target.url}/rest/v1/${pathAndQuery}`, {
    cache: "no-store",
    ...init,
    headers: {
      apikey: target.key,
      Authorization: `Bearer ${target.key}`,
      Accept: "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`REST request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export async function fetchPublicSemesters(): Promise<Semester[]> {
  const cached = await tryEdgeCatalog<Semester[]>("type=semesters");
  if (cached) return cached;

  const { primary, secondary } = getTargets();
  if (!secondary) {
    return fetchRest<Semester[]>(primary, "semesters?select=*&order=order.asc");
  }

  const results = await Promise.allSettled([
    fetchRest<Semester[]>(primary, "semesters?select=*&order=order.asc"),
    fetchRest<Semester[]>(secondary, "semesters?select=*&order=order.asc"),
  ]);

  const merged: Semester[] = [];
  for (const r of results) {
    if (r.status === "fulfilled" && Array.isArray(r.value)) {
      merged.push(...r.value);
    }
  }
  if (merged.length === 0 && results[0].status === "rejected") {
    throw results[0].reason;
  }
  const unique = Array.from(new Map(merged.map((s) => [s.id, s])).values());
  return unique.sort((a, b) => a.order - b.order);
}

export async function fetchPublicSemesterById(id: number): Promise<Semester | null> {
  const cached = await tryEdgeCatalog<Semester | null>(`type=semester&id=${id}`);
  if (cached !== null) return cached;

  const { primary, secondary } = getTargets();
  if (!secondary) {
    const rows = await fetchRest<Semester[]>(primary, `semesters?select=*&id=eq.${id}&limit=1`);
    return rows[0] ?? null;
  }

  const results = await Promise.allSettled([
    fetchRest<Semester[]>(primary, `semesters?select=*&id=eq.${id}&limit=1`),
    fetchRest<Semester[]>(secondary, `semesters?select=*&id=eq.${id}&limit=1`),
  ]);
  for (const r of results) {
    if (r.status === "fulfilled" && r.value[0]) {
      return r.value[0];
    }
  }
  for (const result of results) {
    if (result.status === "rejected") throw result.reason;
  }
  return null;
}

export async function fetchPublicSubjectsBySemester(
  semesterId: number,
  semesterNumber: number
): Promise<Subject[]> {
  const cached = await tryEdgeCatalog<Subject[]>(
    `type=subjects&semesterId=${semesterId}&order=${semesterNumber}`
  );
  if (cached) return cached;

  const { primary, secondary } = getTargets();
  const target = semesterNumber >= 4 && secondary ? secondary : primary;
  return fetchRest<Subject[]>(
    target,
    `subjects?select=*&semester_id=eq.${semesterId}&order=code.asc`
  );
}

export async function fetchPublicSubjectById(
  id: number
): Promise<SubjectWithRelations | null> {
  const cached = await tryEdgeCatalog<SubjectWithRelations | null>(`type=subject&id=${id}`);
  if (cached) return cached;

  const { primary, secondary } = getTargets();
  const path = `subjects?select=*,semesters(name,order),resources(*)&id=eq.${id}&limit=1`;

  if (!secondary) {
    const rows = await fetchRest<SubjectWithRelations[]>(primary, path);
    return rows[0] ?? null;
  }

  const results = await Promise.allSettled([
    fetchRest<SubjectWithRelations[]>(primary, path),
    fetchRest<SubjectWithRelations[]>(secondary, path),
  ]);

  const primaryRow = results[0].status === "fulfilled" ? results[0].value[0] ?? null : null;
  const secondaryRow = results[1].status === "fulfilled" ? results[1].value[0] ?? null : null;

  const hasResources = (row: SubjectWithRelations | null) =>
    Boolean(row && Array.isArray(row.resources) && row.resources.length > 0);

  if (hasResources(secondaryRow)) return secondaryRow;
  if (hasResources(primaryRow)) return primaryRow;
  if (!primaryRow && !secondaryRow) {
    for (const result of results) {
      if (result.status === "rejected") throw result.reason;
    }
  }
  return primaryRow || secondaryRow;
}

export async function fetchPublicNotices(): Promise<NoticeRecord[]> {
  const { primary, secondary } = getTargets();
  const path = "notices?select=*&order=created_at.desc";

  try {
    const queries = [
      fetchRest<NoticeRecord[]>(primary, path, { cache: "no-store" }),
      ...(secondary ? [fetchRest<NoticeRecord[]>(secondary, path, { cache: "no-store" })] : []),
    ];
    const results = await Promise.allSettled(queries);
    const merged: NoticeRecord[] = [];
    let anySuccess = false;

    for (const res of results) {
      if (res.status === "fulfilled" && Array.isArray(res.value)) {
        anySuccess = true;
        merged.push(...res.value);
      }
    }

    if (anySuccess) {
      return normalizeNotices(
        Array.from(new Map(merged.map((n) => [n.id, n])).values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
      );
    }

    const edgeFallback = await tryEdgeCatalog<NoticeRecord[]>("type=notices");
    return normalizeNotices(edgeFallback || []);
  } catch (err) {
    if (err instanceof Error && err.message.includes("404")) {
      return [];
    }
    const edgeFallback = await tryEdgeCatalog<NoticeRecord[]>("type=notices").catch(() => null);
    if (edgeFallback) return normalizeNotices(edgeFallback);
    throw err;
  }
}

export const EMAIL_SUBSCRIBED_EVENT = "notescsbs:email-subscribed";
const SUBSCRIBED_STORAGE_KEY = "hasSeenSubscription";
const SUBSCRIBED_EMAIL_KEY = "notescsbs_subscribed_email";
const PENDING_EMAIL_SYNC_KEY = "notescsbs_pending_email_sync";
const LAST_SYNCED_KEY = "notescsbs_last_synced_at";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GOOGLE_FORM_URL =
  "https://docs.google.com/forms/d/e/1FAIpQLSc-uW3LdcGfrmXbL7EC-7SUwNcFSJoIj0gV6XJCA6UVePqshA/formResponse";

export function isValidEmailAddress(raw: string): boolean {
  return EMAIL_REGEX.test(raw.trim());
}

export function getLastSyncedAt(): number {
  const raw = getPersistentItem(LAST_SYNCED_KEY);
  return raw ? parseInt(raw, 10) || 0 : 0;
}

export function recordLastSyncedAt(ts = Date.now()): void {
  setPersistentItem(LAST_SYNCED_KEY, String(ts));
}

export function hasPendingEmailSync(): boolean {
  return Boolean(getPersistentItem(PENDING_EMAIL_SYNC_KEY));
}

export function isEmailAlreadySubscribed(): boolean {
  return (
    getPersistentItem(SUBSCRIBED_STORAGE_KEY) === "true" ||
    Boolean(getPersistentItem(SUBSCRIBED_EMAIL_KEY))
  );
}

export function getSubscribedEmail(): string {
  return getPersistentItem(SUBSCRIBED_EMAIL_KEY) || "";
}

export function markEmailSubscribed(email?: string): void {
  setPersistentItem(SUBSCRIBED_STORAGE_KEY, "true");
  if (email && isValidEmailAddress(email)) {
    setPersistentItem(SUBSCRIBED_EMAIL_KEY, email.trim().toLowerCase());
  }
  try {
    window.dispatchEvent(new CustomEvent(EMAIL_SUBSCRIBED_EVENT));
  } catch {
    // ignore window event errors
  }
}

function sendToGoogleForm(cleanEmail: string): void {
  const params = new URLSearchParams();
  params.append("entry.2024456662", cleanEmail);
  params.append("submit", "Submit");
  void fetch(`${GOOGLE_FORM_URL}?${params.toString()}`, {
    method: "POST",
    mode: "no-cors",
  }).catch(() => undefined);
}

/**
 * Submits a validated email to the existing institutional Google Form (Google Sheet shown in Super Admin)
 * AND Supabase `subscribers` table. If offline or unreachable, queues the email in persistent
 * storage (localStorage + Android SharedPreferences) for automatic flush on reconnect.
 */
export async function submitInstitutionalEmail(
  rawEmail: string
): Promise<"invalid" | "inserted" | "duplicate" | "queued_offline"> {
  const cleanEmail = rawEmail.trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    return "invalid";
  }

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    setPersistentItem(PENDING_EMAIL_SYNC_KEY, cleanEmail);
    markEmailSubscribed(cleanEmail);
    return "queued_offline";
  }

  try {
    const status = await insertPublicSubscriber(cleanEmail);
    sendToGoogleForm(cleanEmail);
    removePersistentItem(PENDING_EMAIL_SYNC_KEY);
    markEmailSubscribed(cleanEmail);
    recordLastSyncedAt();
    return status;
  } catch {
    setPersistentItem(PENDING_EMAIL_SYNC_KEY, cleanEmail);
    markEmailSubscribed(cleanEmail);
    return "queued_offline";
  }
}

/**
 * Automatically retries any offline-queued email registration once connectivity returns.
 */
export async function flushPendingEmailSync(): Promise<boolean> {
  const pending = getPersistentItem(PENDING_EMAIL_SYNC_KEY);
  if (!pending || !isValidEmailAddress(pending)) {
    if (pending) removePersistentItem(PENDING_EMAIL_SYNC_KEY);
    return false;
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }

  try {
    await insertPublicSubscriber(pending);
    sendToGoogleForm(pending);
    removePersistentItem(PENDING_EMAIL_SYNC_KEY);
    recordLastSyncedAt();
    try {
      window.dispatchEvent(new CustomEvent(EMAIL_SUBSCRIBED_EVENT));
    } catch {
      // ignore
    }
    return true;
  } catch {
    return false;
  }
}

export async function insertPublicSubscriber(
  rawEmail: string
): Promise<"inserted" | "duplicate"> {
  const { primary } = getTargets();
  if (!primary.url || !primary.key) {
    throw new Error("Supabase REST configuration missing");
  }

  const res = await fetch(`${primary.url}/rest/v1/subscribers`, {
    method: "POST",
    headers: {
      apikey: primary.key,
      Authorization: `Bearer ${primary.key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify([{ email: rawEmail.trim().toLowerCase() }]),
  });

  if (res.ok) return "inserted";
  if (res.status === 409) return "duplicate";

  const errText = await res.text().catch(() => "");
  if (errText.includes("23505")) return "duplicate";
  throw new Error(errText || `Subscriber insert failed (${res.status})`);
}

export async function insertPublicAnalyticsEvent(
  payload: Record<string, unknown>
): Promise<void> {
  const { primary } = getTargets();
  if (!primary.url || !primary.key) return;

  await fetch(`${primary.url}/rest/v1/analytics_events`, {
    method: "POST",
    keepalive: true,
    headers: {
      apikey: primary.key,
      Authorization: `Bearer ${primary.key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify([payload]),
  });
}

export async function fetchPublicSemesterSyllabi(): Promise<SemesterSyllabusRecord[]> {
  const { primary, secondary } = getTargets();
  const path = "semester_syllabi?select=*&order=created_at.desc";

  try {
    const queries = [
      fetchRest<SemesterSyllabusRecord[]>(primary, path, { cache: "no-store" }),
      ...(secondary ? [fetchRest<SemesterSyllabusRecord[]>(secondary, path, { cache: "no-store" })] : []),
    ];
    const results = await Promise.allSettled(queries);
    const merged: SemesterSyllabusRecord[] = [];
    let anySuccess = false;

    for (const res of results) {
      if (res.status === "fulfilled" && Array.isArray(res.value)) {
        anySuccess = true;
        merged.push(...res.value);
      }
    }

    if (anySuccess) {
      return Array.from(new Map(merged.map((s) => [s.id, s])).values())
        .map((s) => ({
          ...s,
          title: cleanUiDashes(s.title),
          scheme: s.scheme ? cleanUiDashes(s.scheme) : s.scheme,
        }))
        .sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }

    const edgeFallback = await tryEdgeCatalog<SemesterSyllabusRecord[]>("type=syllabi");
    return edgeFallback || [];
  } catch {
    const edgeFallback = await tryEdgeCatalog<SemesterSyllabusRecord[]>("type=syllabi").catch(() => null);
    return edgeFallback || [];
  }
}

export async function fetchPublicNotifications(limit = 20): Promise<AppNotification[]> {
  const { primary } = getTargets();
  if (!primary.url || !primary.key) return [];
  try {
    const rows = await fetchRest<AppNotification[]>(
      primary,
      `notifications?select=*&order=created_at.desc&limit=${limit}`,
      { cache: "no-store" }
    );
    return normalizeNotifications(rows);
  } catch {
    return [];
  }
}

export async function upsertPublicPushSubscription(payload: {
  endpoint: string;
  p256dh?: string | null;
  auth?: string | null;
  platform?: string;
  userAgent?: string;
}): Promise<void> {
  const { primary } = getTargets();
  if (!primary.url || !primary.key) return;

  await fetch(`${primary.url}/rest/v1/rpc/upsert_push_subscription`, {
    method: "POST",
    headers: {
      apikey: primary.key,
      Authorization: `Bearer ${primary.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      _endpoint: payload.endpoint,
      _p256dh: payload.p256dh ?? null,
      _auth: payload.auth ?? null,
      _platform: payload.platform ?? "web",
      _user_agent: payload.userAgent ?? null,
    }),
  });
}
