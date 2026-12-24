import { Capacitor } from "@capacitor/core";
import { getCleanFileExtension, isSafeHttpUrl } from "@/lib/public-rest";

export type SubjectSectionKey = "notes" | "syllabus" | "lab" | "pyq" | "books";

export interface SubjectResource {
  id: string;
  title: string;
  file_url: string;
  type: "notes" | "lab" | "syllabus" | "cie1" | "cie2" | "cie3" | "see" | "book";
  unit?: string;
  year: string;
  description?: string;
}

export interface SubjectDetailData {
  id: number;
  name: string;
  code: string;
  semester_id: number;
  is_lab?: boolean;
  subject_type?: string;
  resources: SubjectResource[];
}

export function getSectionFromType(type: string, title?: string): SubjectSectionKey {
  if (type === "syllabus" || (type === "book" && /syllabus/i.test(title || ""))) {
    return "syllabus";
  }
  if (type === "lab") return "lab";
  if (type === "book") return "books";
  if (["cie1", "cie2", "cie3", "see"].includes(type)) return "pyq";
  return "notes";
}

export function getShortFileTag(url: string): string {
  const lower = (url || "").toLowerCase();
  if (lower.includes("docs.google.com/presentation")) return "SLIDES";
  if (lower.includes("docs.google.com/document")) return "DOCS";
  if (lower.includes("docs.google.com/spreadsheets")) return "SHEETS";
  if (lower.includes("drive.google.com")) return "DRIVE";
  const ext = getCleanFileExtension(url).toUpperCase();
  return ext && ext.length <= 5 ? ext : "FILE";
}

export function getUnitNumber(unit?: string): number | null {
  if (!unit) return null;
  const m = unit.match(/\b([1-5])\b/);
  return m ? parseInt(m[1], 10) : null;
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!isSafeHttpUrl(url)) return;
  if (Capacitor.isNativePlatform()) {
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
      return;
    } catch {
      // Fallback below
    }
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
