/**
 * Admin Utility Functions
 * Centralized helpers for the admin panel
 */

import { supabase, getSupabaseClient, hasSplitDatabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// ============================================================
// TYPE DEFINITIONS
// ============================================================

export type ResourceType = Database["public"]["Enums"]["resource_type"];
export type SubjectMode = "theory" | "lab" | "tutorial";
export type AdminRole = "super_admin" | "admin";

export interface Resource {
  id: number;
  title: string;
  file_url: string;
  type: ResourceType;
  unit: string | null;
  year: number | null;
  subject_id: number;
  created_at: string;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  semester_id: number;
  is_lab: boolean;
  subject_type?: SubjectMode | string;
}

export function normalizeSubjectMode(subject: Pick<Subject, "is_lab" | "subject_type">): SubjectMode {
  if (subject.subject_type === "lab" || subject.subject_type === "tutorial" || subject.subject_type === "theory") {
    return subject.subject_type;
  }
  return subject.is_lab ? "lab" : "theory";
}

export function getSubjectModeLabel(mode: SubjectMode): string {
  switch (mode) {
    case "lab":
      return "Lab Only";
    case "tutorial":
      return "Tutorial";
    default:
      return "Theory";
  }
}

export interface Semester {
  id: number;
  name: string;
  order: number;
}

export interface Unit {
  id: number;
  unit_number: number;
  unit_name: string;
  subject_id: number;
}

export interface ResourceInput {
  subject_id: number;
  title: string;
  file_url: string;
  type: ResourceType;
  unit?: string | null;
  year?: number | null;
}

// ============================================================
// GOOGLE DRIVE LINK UTILITIES
// ============================================================

/**
 * Validates if a URL is a Google Drive link
 */
export function isValidDriveLink(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.includes("drive.google.com") ||
    trimmed.includes("docs.google.com")
  );
}

/**
 * Extracts the file ID from various Google Drive URL formats
 */
export function extractDriveFileId(url: string): string | null {
  if (!url) return null;

  // Format: /file/d/FILE_ID/...
  const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];

  // Format: ?id=FILE_ID or &id=FILE_ID
  const idMatch = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch) return idMatch[1];

  // Format: /document/d/FILE_ID/... (Google Docs)
  const docMatch = url.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch) return docMatch[1];

  // Format: /presentation/d/FILE_ID/... (Google Slides)
  const slideMatch = url.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (slideMatch) return slideMatch[1];

  // Format: /spreadsheets/d/FILE_ID/... (Google Sheets)
  const sheetMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch) return sheetMatch[1];

  return null;
}

/**
 * Extract clean lowercase file extension from URL (ignoring query params & hash)
 */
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

/**
 * Converts any Google Drive / Docs / Slides / Sheets URL to the optimal embed/preview format
 */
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

/**
 * Converts a Google Drive / Docs / Slides URL to a direct download URL
 */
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

/**
 * Gets the Drive view URL (for opening in browser)
 */
export function getDriveViewUrl(url: string): string {
  const fileId = extractDriveFileId(url);
  if (fileId) {
    return `https://drive.google.com/file/d/${fileId}/view`;
  }
  return url;
}

// ============================================================
// VALIDATION UTILITIES
// ============================================================

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validate that a URL is an http(s) URL (blocks javascript:, data:, etc.)
 */
export function isSafeHttpUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Extract the object path inside the 'resources' Supabase Storage bucket from a public/signed URL
 */
export function extractStoragePathFromUrl(fileUrl: string): string | null {
  if (!fileUrl) return null;
  const markers = [
    "/storage/v1/object/public/resources/",
    "/storage/v1/object/sign/resources/",
    "/storage/v1/object/authenticated/resources/",
  ];
  for (const marker of markers) {
    const idx = fileUrl.indexOf(marker);
    if (idx !== -1) {
      const pathPart = fileUrl.slice(idx + marker.length).split("?")[0];
      return decodeURIComponent(pathPart);
    }
  }
  return null;
}

/**
 * Delete a single file from Supabase Storage 'resources' bucket if the URL belongs to it
 */
export async function deleteStorageFileByUrl(fileUrl: string, semesterNumber = 1): Promise<void> {
  const path = extractStoragePathFromUrl(fileUrl);
  if (!path) return;
  const client = getSupabaseClient(semesterNumber);
  const { error } = await client.storage.from("resources").remove([path]);
  if (error) {
    console.warn("Storage cleanup warning (single file):", error.message);
  }
}

/**
 * Delete ALL Supabase Storage files associated with a subject (both by resource URLs and folder listing)
 */
export async function deleteSubjectStorageFiles(subjectId: number, semesterNumber = 1): Promise<void> {
  const client = getSupabaseClient(semesterNumber);
  const pathsToDelete = new Set<string>();

  // 1. Collect paths referenced by resources table rows
  const { data: resRows } = await client
    .from("resources")
    .select("file_url")
    .eq("subject_id", subjectId);

  (resRows || []).forEach((row) => {
    const path = extractStoragePathFromUrl(row.file_url);
    if (path) pathsToDelete.add(path);
  });

  // 2. Also list files directly inside the `${subjectId}/` storage folder
  const collectFolderFiles = async (prefix: string) => {
    const { data: items, error } = await client.storage
      .from("resources")
      .list(prefix, { limit: 1000 });
    if (error || !items) return;
    for (const item of items) {
      const fullPath = `${prefix}/${item.name}`;
      if (item.id) {
        pathsToDelete.add(fullPath);
      } else {
        await collectFolderFiles(fullPath);
      }
    }
  };

  await collectFolderFiles(`${subjectId}`);

  const allPaths = Array.from(pathsToDelete);
  for (let i = 0; i < allPaths.length; i += 100) {
    const chunk = allPaths.slice(i, i + 100);
    const { error } = await client.storage.from("resources").remove(chunk);
    if (error) {
      console.warn("Storage cleanup warning (subject batch):", error.message);
    }
  }
}

/**
 * Validates the resource form data before submission
 */
export function validateResourceForm(data: {
  subject_id?: number;
  title?: string;
  file_url?: string;
  type?: ResourceType;
}): ValidationResult {
  const errors: string[] = [];

  if (!data.subject_id) {
    errors.push("Please select a subject");
  }

  if (!data.title?.trim()) {
    errors.push("Title is required");
  }

  if (!data.file_url?.trim()) {
    errors.push("File URL is required");
  } else if (!isSafeHttpUrl(data.file_url)) {
    errors.push("Please enter a valid http:// or https:// URL");
  }

  if (!data.type) {
    errors.push("Resource type is required");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates PDF file before upload
 */
export function isValidPDF(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

// ============================================================
// FORMATTING UTILITIES
// ============================================================

/**
 * Format date for display
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format relative time (e.g., "2 hours ago")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateString);
}

/**
 * Truncate a URL for display
 */
export function truncateUrl(url: string, maxLength = 40): string {
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength - 3) + "...";
}

/**
 * Get human-readable resource type label
 */
export function getResourceTypeLabel(type: ResourceType): string {
  const labels: Record<ResourceType, string> = {
    notes: "Notes",
    cie1: "CIE-1",
    cie2: "CIE-2",
    cie3: "CIE-3",
    see: "SEE",
    book: "Book",
  };
  return labels[type] || type;
}

/**
 * Get storage type from URL
 */
export function getStorageType(url: string): "drive" | "supabase" | "other" {
  if (url.includes("drive.google.com") || url.includes("docs.google.com")) {
    return "drive";
  }
  if (url.includes("supabase.co")) {
    return "supabase";
  }
  return "other";
}

// ============================================================
// RESOURCE STATISTICS
// ============================================================

export interface ResourceStats {
  total: number;
  notes: number;
  pyqs: number;
  books: number;
  byType: Record<ResourceType, number>;
  driveCount: number;
  supabaseCount: number;
}

/**
 * Compute statistics from a list of resources
 */
export function computeResourceStats(resources: Resource[]): ResourceStats {
  const byType: Record<ResourceType, number> = {
    notes: 0,
    cie1: 0,
    cie2: 0,
    cie3: 0,
    see: 0,
    book: 0,
  };

  let driveCount = 0;
  let supabaseCount = 0;

  for (const r of resources) {
    byType[r.type] = (byType[r.type] || 0) + 1;
    const storage = getStorageType(r.file_url);
    if (storage === "drive") driveCount++;
    if (storage === "supabase") supabaseCount++;
  }

  return {
    total: resources.length,
    notes: byType.notes,
    pyqs: byType.cie1 + byType.cie2 + byType.cie3 + byType.see,
    books: byType.book,
    byType,
    driveCount,
    supabaseCount,
  };
}

// ============================================================
// SUPABASE HELPER FUNCTIONS
// ============================================================

/**
 * Add a resource to the database
 */
export async function addResource(data: ResourceInput, semester: number) {
  const client = getSupabaseClient(semester);
  const { error } = await client.from("resources").insert(data);
  if (error) {
    console.error("Supabase Error (addResource):", error);
    throw error;
  }
  return true;
}

/**
 * Update a resource in the database
 */
export async function updateResource(
  id: number,
  data: Partial<ResourceInput>,
  semester: number
) {
  const client = getSupabaseClient(semester);
  const { error } = await client
    .from("resources")
    .update(data)
    .eq("id", id);
  if (error) {
    console.error("Supabase Error (updateResource):", error);
    throw error;
  }
  return true;
}

/**
 * Delete a resource from the database
 */
export async function deleteResource(id: number, semester: number) {
  const client = getSupabaseClient(semester);
  const { error } = await client
    .from("resources")
    .delete()
    .eq("id", id);
  if (error) {
    console.error("Supabase Error (deleteResource):", error);
    throw error;
  }
  return true;
}

/**
 * Fetch all resources for a subject
 */
export async function fetchResourcesBySubject(subjectId: number, semester: number) {
  const client = getSupabaseClient(semester);
  const { data, error } = await client
    .from("resources")
    .select("*")
    .eq("subject_id", subjectId)
    .order("type")
    .order("unit");
  if (error) {
    console.error("Supabase Error (fetchResourcesBySubject):", error);
    throw error;
  }
  return (data || []) as Resource[];
}

/**
 * Fetch all semesters
 * Note: Since semesters might be split or duplicated, we fetch from both and merge/deduplicate
 */
export async function fetchSemesters() {
  try {
    const { data: oldSems, error: oldError } = await getSupabaseClient(1)
      .from("semesters")
      .select("*")
      .order("order");

    if (oldError) throw oldError;

    if (hasSplitDatabase) {
      try {
        const { data: newSems, error: newError } = await getSupabaseClient(4)
          .from("semesters")
          .select("*")
          .order("order");

        if (!newError && newSems && newSems.length > 0) {
          const allSems = [...(oldSems || []), ...newSems];
          const uniqueSems = Array.from(new Map(allSems.map(s => [s.id, s])).values());
          return uniqueSems.sort((a, b) => a.order - b.order) as Semester[];
        }
      } catch (e) {
        console.warn("Could not fetch semesters from new database:", e);
      }
    }

    return (oldSems || []) as Semester[];
  } catch (error) {
    console.error("Supabase Error (fetchSemesters):", error);
    throw error;
  }
}

/**
 * Fetch a single semester by ID, checking both databases only when split hosting is enabled
 */
export async function fetchSemesterById(id: number) {
  try {
    const { data: oldData, error: oldError } = await getSupabaseClient(1)
      .from("semesters")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (oldData || !hasSplitDatabase) {
      if (oldError) throw oldError;
      return oldData as Semester;
    }

    const { data: newData, error: newError } = await getSupabaseClient(4)
      .from("semesters")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (newError) throw newError;
    return newData as Semester;
  } catch (error) {
    console.error("Supabase Error (fetchSemesterById):", error);
    throw error;
  }
}

/**
 * Fetch a single subject by ID, checking both databases only when split hosting is enabled
 */
export async function fetchSubjectById(id: number) {
  try {
    const { data: oldData, error: oldError } = await getSupabaseClient(1)
      .from("subjects")
      .select("*, semesters(name, order), resources(*)")
      .eq("id", id)
      .maybeSingle();

    if (!hasSplitDatabase || (oldData && Array.isArray((oldData as { resources?: unknown[] }).resources) && (oldData as { resources?: unknown[] }).resources!.length > 0)) {
      if (oldError) throw oldError;
      return oldData;
    }

    const { data: newData, error: newError } = await getSupabaseClient(4)
      .from("subjects")
      .select("*, semesters(name, order), resources(*)")
      .eq("id", id)
      .maybeSingle();

    if (newError) throw newError;
    return newData || oldData;
  } catch (error) {
    console.error("Supabase Error (fetchSubjectById):", error);
    throw error;
  }
}

/**
 * Fetch subjects for a semester
 */
export async function fetchSubjectsBySemester(semesterId: number, semesterNumber: number) {
  const client = getSupabaseClient(semesterNumber);
  const { data, error } = await client
    .from("subjects")
    .select("*")
    .eq("semester_id", semesterId)
    .order("code");
  if (error) {
    console.error("Supabase Error (fetchSubjectsBySemester):", error);
    throw error;
  }
  return (data || []) as Subject[];
}

/**
 * Check if user has admin or super_admin role
 */
export async function checkIsAdmin(userId: string): Promise<boolean> {
  const { data, error } = await getSupabaseClient(1).rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error) {
    console.error("Supabase Error (checkIsAdmin):", error);
    return false;
  }
  return data === true;
}

/**
 * Resolve the current authenticated user's admin role ('super_admin' | 'admin' | null)
 */
export async function fetchCurrentUserRole(userId?: string): Promise<AdminRole | null> {
  const client = getSupabaseClient(1);
  const { data: rpcRole, error: rpcError } = await client.rpc("get_my_role");

  if (!rpcError && (rpcRole === "super_admin" || rpcRole === "admin")) {
    return rpcRole;
  }

  let uid = userId;
  if (!uid) {
    const { data: { user } } = await client.auth.getUser();
    uid = user?.id;
  }
  if (!uid) return null;

  const { data: roles } = await client
    .from("user_roles")
    .select("role")
    .eq("user_id", uid);

  if (roles?.some((r) => r.role === "super_admin")) return "super_admin";
  if (roles?.some((r) => r.role === "admin")) return "admin";
  return null;
}

/**
 * Fetch subject IDs assigned to a teacher/admin
 */
export async function fetchAssignedSubjectIds(userId: string): Promise<number[]> {
  const { data, error } = await getSupabaseClient(1)
    .from("admin_subject_permissions")
    .select("subject_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Supabase Error (fetchAssignedSubjectIds):", error);
    return [];
  }
  return (data || []).map((row) => row.subject_id);
}
