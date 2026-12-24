import { Capacitor } from "@capacitor/core";
import { extractDriveFileId, getCleanFileExtension, isSafeHttpUrl } from "@/lib/public-rest";

export const APP_DOWNLOADS_EVENT = "notescsbs:app-downloads-changed";

const DOWNLOADS_META_KEY = "notescsbs_offline_downloads_v1";
const CACHE_NAME = "notescsbs-offline-resources-v1";
const NATIVE_DIR = "downloads";

export type OfflineDownloadStatus =
  | "downloading"
  | "available"
  | "failed"
  | "external_only";

export interface OfflineDownloadItem {
  id: string;
  title: string;
  fileUrl: string;
  type: string;
  unit?: string;
  subjectId: number;
  subjectName: string;
  sizeBytes: number;
  mimeType?: string;
  localPath?: string;
  status: OfflineDownloadStatus;
  errorMessage?: string;
  updatedAt: number;
}

export function isExternalEmbedHost(url: string): boolean {
  const lower = (url || "").toLowerCase();
  return (
    Boolean(extractDriveFileId(url)) ||
    lower.includes("docs.google.com") ||
    lower.includes("drive.google.com")
  );
}

function sanitizeFileName(id: string, title: string, url: string): string {
  const ext = getCleanFileExtension(url).replace(/[^a-z0-9]/gi, "").slice(0, 6) || "pdf";
  const safeId = id.replace(/[^a-z0-9_-]/gi, "_").slice(0, 28);
  const safeTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 36);
  return `${safeId}_${safeTitle || "file"}.${ext}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not encode file"));
    reader.onloadend = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function readDownloads(): OfflineDownloadItem[] {
  try {
    const raw = localStorage.getItem(DOWNLOADS_META_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineDownloadItem[]) : [];
  } catch {
    return [];
  }
}

function writeDownloads(list: OfflineDownloadItem[]): void {
  try {
    localStorage.setItem(DOWNLOADS_META_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(APP_DOWNLOADS_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getOfflineDownloads(): OfflineDownloadItem[] {
  return readDownloads().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getOfflineDownloadById(id: string): OfflineDownloadItem | null {
  return readDownloads().find((item) => String(item.id) === String(id)) || null;
}

export function getTotalOfflineBytes(): number {
  return readDownloads()
    .filter((i) => i.status === "available")
    .reduce((acc, i) => acc + (i.sizeBytes || 0), 0);
}

function upsertDownload(item: OfflineDownloadItem): void {
  const existing = readDownloads().filter((x) => String(x.id) !== String(item.id));
  writeDownloads([item, ...existing]);
}

/**
 * Downloads direct CORS-permitted files into private app storage (Capacitor Filesystem
 * `Directory.Data/downloads/` on Android, Cache API on web). Google Drive / Docs / Slides
 * hosts are honestly marked `external_only` rather than faking offline availability.
 */
export async function downloadResourceOffline(input: {
  id: string;
  title: string;
  fileUrl: string;
  type: string;
  unit?: string;
  subjectId: number;
  subjectName: string;
}): Promise<OfflineDownloadItem> {
  const id = String(input.id);

  if (!isSafeHttpUrl(input.fileUrl)) {
    const failed: OfflineDownloadItem = {
      ...input,
      id,
      sizeBytes: 0,
      status: "failed",
      errorMessage: "Invalid file link.",
      updatedAt: Date.now(),
    };
    upsertDownload(failed);
    return failed;
  }

  if (isExternalEmbedHost(input.fileUrl)) {
    const external: OfflineDownloadItem = {
      ...input,
      id,
      sizeBytes: 0,
      status: "external_only",
      errorMessage: "Hosted externally on Google Drive. Open online or save via browser.",
      updatedAt: Date.now(),
    };
    upsertDownload(external);
    return external;
  }

  const pending: OfflineDownloadItem = {
    ...input,
    id,
    sizeBytes: 0,
    status: "downloading",
    updatedAt: Date.now(),
  };
  upsertDownload(pending);

  try {
    const response = await fetch(input.fileUrl, { mode: "cors" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error("Empty response");
    }
    const mimeType = blob.type || "application/octet-stream";

    // Native Android: write to private app storage (no broad storage permission required)
    if (Capacitor.isNativePlatform()) {
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const filename = sanitizeFileName(id, input.title, input.fileUrl);
      const localPath = `${NATIVE_DIR}/${filename}`;
      const base64 = await blobToBase64(blob);
      await Filesystem.writeFile({
        path: localPath,
        data: base64,
        directory: Directory.Data,
        recursive: true,
      });
      const stat = await Filesystem.stat({ path: localPath, directory: Directory.Data });
      const done: OfflineDownloadItem = {
        ...pending,
        sizeBytes: stat.size || blob.size,
        mimeType,
        localPath,
        status: "available",
        errorMessage: undefined,
        updatedAt: Date.now(),
      };
      upsertDownload(done);
      return done;
    }

    // Web/PWA fallback: Cache API
    if (typeof caches === "undefined") {
      throw new Error("Offline storage unavailable");
    }
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      input.fileUrl,
      new Response(blob, { headers: { "Content-Type": mimeType } })
    );
    const done: OfflineDownloadItem = {
      ...pending,
      sizeBytes: blob.size,
      mimeType,
      status: "available",
      errorMessage: undefined,
      updatedAt: Date.now(),
    };
    upsertDownload(done);
    return done;
  } catch {
    const failed: OfflineDownloadItem = {
      ...pending,
      status: "failed",
      errorMessage: "Source blocked offline download or connection dropped. Retry or open online.",
      updatedAt: Date.now(),
    };
    upsertDownload(failed);
    return failed;
  }
}

export async function removeOfflineDownload(id: string): Promise<void> {
  const list = readDownloads();
  const target = list.find((i) => String(i.id) === String(id));
  if (target) {
    if (target.localPath && Capacitor.isNativePlatform()) {
      try {
        const { Filesystem, Directory } = await import("@capacitor/filesystem");
        await Filesystem.deleteFile({ path: target.localPath, directory: Directory.Data });
      } catch {
        // ignore missing file cleanup errors
      }
    }
    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.delete(target.fileUrl);
      } catch {
        // ignore cache delete failures
      }
    }
  }
  writeDownloads(list.filter((i) => String(i.id) !== String(id)));
}

export async function clearAllOfflineDownloads(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      await Filesystem.rmdir({
        path: NATIVE_DIR,
        directory: Directory.Data,
        recursive: true,
      });
    } catch {
      // ignore if folder does not exist
    }
  }
  if (typeof caches !== "undefined") {
    try {
      await caches.delete(CACHE_NAME);
    } catch {
      // ignore
    }
  }
  writeDownloads([]);
}

export async function getOfflineBlobUrl(
  fileUrl: string,
  item?: Pick<OfflineDownloadItem, "localPath" | "mimeType">
): Promise<string | null> {
  if (item?.localPath && Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory } = await import("@capacitor/filesystem");
      const file = await Filesystem.readFile({
        path: item.localPath,
        directory: Directory.Data,
      });
      const base64 = typeof file.data === "string" ? file.data : "";
      if (!base64) return null;
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: item.mimeType || "application/pdf" });
      return URL.createObjectURL(blob);
    } catch {
      return null;
    }
  }

  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const match = await cache.match(fileUrl);
    if (!match) return null;
    const blob = await match.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
