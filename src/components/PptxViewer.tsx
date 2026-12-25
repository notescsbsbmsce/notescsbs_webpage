import { useEffect, useRef, useState } from "react";
import { init } from "pptx-preview";
import type { PPTXPreviewer } from "pptx-preview/dist/previewer/PPTXPreviewer";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Loader2 } from "@/components/icons";
import { openExternalUrl } from "@/components/subject/types";

interface PptxViewerProps {
  url: string;
  title?: string;
}

export default function PptxViewer({ url, title = "Presentation" }: PptxViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const previewerRef = useRef<PPTXPreviewer | null>(null);
  const bufferRef = useRef<ArrayBuffer | null>(null);

  const [mode, setMode] = useState<"slide" | "list">("list");
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideCount, setSlideCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fallbackOffice, setFallbackOffice] = useState(false);
  const [containerWidth, setContainerWidth] = useState(960);

  // Track responsive container width across mobile, tablet, and desktop
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.max(280, Math.min(1120, Math.floor(el.clientWidth - 24)));
      setContainerWidth((prev) => (Math.abs(prev - next) > 16 ? next : prev));
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fetch PPTX ArrayBuffer once per URL
  useEffect(() => {
    const controller = new AbortController();
    bufferRef.current = null;
    setLoading(true);
    setFallbackOffice(false);
    setSlideIndex(0);
    setSlideCount(0);

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then(async (buf) => {
        if (controller.signal.aborted) return;
        bufferRef.current = buf;
        await renderSlides(buf, containerWidth, mode);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.warn("Direct PPTX fetch failed, falling back to Office viewer:", err);
        setFallbackOffice(true);
        setLoading(false);
      });

    return () => {
      controller.abort();
      if (previewerRef.current) {
        try {
          previewerRef.current.destroy();
        } catch {
          // ignore cleanup error
        }
        previewerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // Re-render cleanly if user switches slide/list mode or device width changes significantly
  useEffect(() => {
    if (bufferRef.current && !fallbackOffice) {
      renderSlides(bufferRef.current, containerWidth, mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerWidth, mode]);

  const renderSlides = async (buf: ArrayBuffer, width: number, viewMode: "slide" | "list") => {
    const stage = stageRef.current;
    if (!stage) return;

    setLoading(true);
    if (previewerRef.current) {
      try {
        previewerRef.current.destroy();
      } catch {
        // ignore
      }
      previewerRef.current = null;
    }
    stage.innerHTML = "";

    const height = Math.max(200, Math.round((width * 9) / 16));
    try {
      const previewer = init(stage, {
        width,
        height,
        mode: viewMode,
      });
      previewerRef.current = previewer;
      await previewer.preview(buf);
      setSlideCount(previewer.slideCount || 0);
      setSlideIndex(previewer.currentIndex || 0);
    } catch (err) {
      console.warn("pptx-preview render failed, falling back to Office viewer:", err);
      setFallbackOffice(true);
    } finally {
      setLoading(false);
    }
  };

  const handlePrev = () => {
    const p = previewerRef.current;
    if (!p || slideIndex <= 0) return;
    p.renderPreSlide();
    setSlideIndex(p.currentIndex);
  };

  const handleNext = () => {
    const p = previewerRef.current;
    if (!p || slideIndex >= slideCount - 1) return;
    p.renderNextSlide();
    setSlideIndex(p.currentIndex);
  };

  if (fallbackOffice) {
    return (
      <div className="w-full h-full flex flex-col bg-background">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border bg-muted/40 text-xs">
          <span className="text-muted-foreground">
            Using cloud presentation viewer for <strong className="text-foreground">{title}</strong>
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => void openExternalUrl(url)}
            >
              <Download className="h-3.5 w-3.5" />
              Download PPTX
            </Button>
          </div>
        </div>
        <iframe
          src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`}
          className="w-full flex-1 border-0 bg-white"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          title={title}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col bg-muted/20 overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 py-2.5 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-2">
          {mode === "slide" && slideCount > 0 && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrev}
                disabled={slideIndex <= 0 || loading}
                className="h-8 px-2.5 rounded-lg"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-xs font-bold tabular-nums px-2">
                Slide {slideIndex + 1} / {slideCount}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleNext}
                disabled={slideIndex >= slideCount - 1 || loading}
                className="h-8 px-2.5 rounded-lg"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}
          {mode === "list" && slideCount > 0 && (
            <span className="text-xs font-bold text-muted-foreground">
              {slideCount} Slides
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-muted border border-border">
            <Button
              type="button"
              size="sm"
              variant={mode === "slide" ? "default" : "ghost"}
              className="h-7 px-2.5 text-[10px] font-bold uppercase"
              onClick={() => setMode("slide")}
            >
              Slide View
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "list" ? "default" : "ghost"}
              className="h-7 px-2.5 text-[10px] font-bold uppercase"
              onClick={() => setMode("list")}
            >
              Scroll All
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => setFallbackOffice(true)}
            title="Switch to Microsoft Office Viewer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cloud Viewer</span>
          </Button>
        </div>
      </div>

      {/* Responsive Slide Canvas */}
      <div className="relative flex-1 min-h-0 w-full overflow-y-auto overflow-x-auto overscroll-contain touch-pan-y flex items-start justify-center p-3 sm:p-6">
        {loading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-xs font-semibold text-muted-foreground">Rendering slides...</p>
          </div>
        )}
        <div
          ref={stageRef}
          className="pptx-stage shadow-xl rounded-xl bg-white max-w-full"
        />
      </div>
    </div>
  );
}
