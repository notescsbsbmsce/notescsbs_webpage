import { lazy, Suspense, useEffect, useState } from "react";
import {
  extractDriveFileId,
  getCleanFileExtension,
  isSafeHttpUrl,
  optimizeDriveUrl,
} from "@/lib/public-rest";
import { openExternalUrl } from "@/components/subject/types";
import { Button } from "@/components/ui/button";
import { Code, Download, ExternalLink, FileText, Info, Loader2, ShieldAlert } from "@/components/icons";

const PptxViewer = lazy(() => import("@/components/PptxViewer"));

interface UniversalFileViewerProps {
  url: string;
  title?: string;
}

type DetectedKind =
  | "google"
  | "pptx"
  | "office"
  | "pdf"
  | "video"
  | "image"
  | "text"
  | "unknown";

function detectKind(url: string): DetectedKind {
  const lower = url.toLowerCase();
  if (
    lower.includes("drive.google.com") ||
    lower.includes("docs.google.com") ||
    extractDriveFileId(url)
  ) {
    return "google";
  }

  const ext = getCleanFileExtension(url);
  if (ext === "pptx") return "pptx";
  if (["ppt", "doc", "docx", "xls", "xlsx", "odt", "ods", "odp"].includes(ext)) return "office";
  if (ext === "pdf") return "pdf";
  if (["mp4", "webm", "ogg", "mov"].includes(ext)) return "video";
  if (["jpg", "jpeg", "png", "gif", "webp", "bmp"].includes(ext)) return "image";
  if (["txt", "md", "c", "cpp", "h", "py", "js", "ts", "java", "json", "css", "sql"].includes(ext)) {
    return "text";
  }
  return "unknown";
}

function TextPreview({ url, title }: { url: string; title: string }) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.text();
      })
      .then((txt) => {
        if (!controller.signal.aborted) {
          setContent(txt);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(true);
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [url]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center gap-4">
        <FileText className="h-12 w-12 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Unable to load text preview directly.</p>
        <Button onClick={() => void openExternalUrl(url)} className="min-h-[44px]">
          <ExternalLink className="h-4 w-4 mr-2" />
          Open File
        </Button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto bg-muted/40">
      <div className="flex items-center gap-2 px-4 py-2 bg-muted border-b border-border sticky top-0">
        <Code className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs sm:text-sm text-muted-foreground font-mono truncate">{title}</span>
      </div>
      <pre className="p-4 text-xs sm:text-sm font-mono whitespace-pre-wrap break-words text-foreground">
        {content}
      </pre>
    </div>
  );
}

function PptOpenHintBanner({ url }: { url: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-amber-500/10 border-b border-amber-500/30 text-xs shrink-0">
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <p className="text-foreground font-medium">
          Having trouble scrolling slides? Open in browser for a fuller view.
        </p>
      </div>
      <div className="flex items-center gap-2 ml-auto shrink-0">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-[40px] px-3.5 rounded-md border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 text-xs font-medium gap-1.5"
          onClick={() => void openExternalUrl(url)}
        >
          <span>Open source</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export function UniversalFileViewer({ url, title = "Resource" }: UniversalFileViewerProps) {
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
  const [pdfEngine, setPdfEngine] = useState<"google" | "native">(isMobile ? "google" : "native");
  const [officeEngine, setOfficeEngine] = useState<"office" | "google">("office");

  const isLocalBlob = url.startsWith("blob:");
  if (!isLocalBlob && !isSafeHttpUrl(url)) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center gap-3">
        <ShieldAlert className="h-12 w-12 text-destructive" />
        <p className="text-sm text-muted-foreground">Blocked unsafe resource URL.</p>
      </div>
    );
  }

  // Local offline blobs (downloaded via Filesystem / Cache API) always render directly
  if (isLocalBlob) {
    return (
      <iframe
        key={url}
        src={url}
        className="w-full h-full border-0 bg-background"
        title={title}
      />
    );
  }

  const kind = detectKind(url);

  if (kind === "google") {
    return (
      <iframe
        key={url}
        src={optimizeDriveUrl(url)}
        className="w-full h-full border-0 bg-white"
        allow="autoplay; encrypted-media; fullscreen"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        title={title}
        loading="lazy"
      />
    );
  }

  if (kind === "pptx") {
    return (
      <div className="w-full h-full min-h-0 flex flex-col">
        <PptOpenHintBanner url={url} />
        <div className="flex-1 min-h-0">
          <Suspense
            fallback={
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-xs font-semibold text-muted-foreground">Loading PPTX viewer...</p>
              </div>
            }
          >
            <PptxViewer url={url} title={title} />
          </Suspense>
        </div>
      </div>
    );
  }

  if (kind === "office") {
    const src =
      officeEngine === "office"
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`
        : `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`;

    return (
      <div className="w-full h-full min-h-0 flex flex-col bg-background">
        <PptOpenHintBanner url={url} />
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-border bg-muted/40 text-xs shrink-0">
          <span className="text-muted-foreground truncate">
            Viewer: <strong className="text-foreground">{officeEngine === "office" ? "Office Online" : "Google Docs Viewer"}</strong>
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px] px-3 text-xs"
              onClick={() => setOfficeEngine((p) => (p === "office" ? "google" : "office"))}
            >
              Switch Viewer
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[40px] px-3 text-xs gap-1"
              onClick={() => void openExternalUrl(url)}
            >
              <Download className="h-3.5 w-3.5" />
              Save
            </Button>
          </div>
        </div>
        <iframe
          key={src}
          src={src}
          className="w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          title={title}
        />
      </div>
    );
  }

  if (kind === "pdf") {
    const src =
      pdfEngine === "google"
        ? `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`
        : url;

    return (
      <div className="w-full h-full flex flex-col bg-background">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-border bg-muted/40 text-xs shrink-0">
          <span className="text-muted-foreground">
            PDF Viewer: <strong className="text-foreground">{pdfEngine === "google" ? "Mobile-Friendly" : "Direct Browser"}</strong>
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[40px] px-3 text-xs"
            onClick={() => setPdfEngine((p) => (p === "google" ? "native" : "google"))}
          >
            {pdfEngine === "google" ? "Try Direct PDF" : "Use Mobile Viewer"}
          </Button>
        </div>
        <iframe
          key={src}
          src={src}
          className="w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          title={title}
        />
      </div>
    );
  }

  if (kind === "video") {
    return (
      <div className="flex items-center justify-center h-full bg-black p-2">
        <video src={url} controls playsInline className="max-w-full max-h-full rounded-lg" title={title}>
          Your browser does not support video playback.
        </video>
      </div>
    );
  }

  if (kind === "image") {
    return (
      <div className="flex items-center justify-center h-full p-4 bg-muted/30 overflow-auto">
        <img src={url} alt={title} className="max-w-full max-h-full object-contain rounded-lg shadow" />
      </div>
    );
  }

  if (kind === "text") {
    return <TextPreview url={url} title={title} />;
  }

  // Unknown extension fallback: try Google Viewer with direct Open/Download action
  return (
    <div className="w-full h-full flex flex-col bg-background">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/40 text-xs shrink-0">
        <span className="text-muted-foreground truncate">Previewing {title}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[40px] px-3 text-xs gap-1"
          onClick={() => void openExternalUrl(url)}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open Original
        </Button>
      </div>
      <iframe
        src={`https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`}
        className="w-full flex-1 border-0 bg-white"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        title={title}
      />
    </div>
  );
}
