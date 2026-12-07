"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

// Lazily load pdfjs from the installed package
let pdfjsLib: typeof import("pdfjs-dist") | null = null;
let pdfjsLoading: Promise<typeof import("pdfjs-dist")> | null = null;

async function getPdfjs() {
  if (pdfjsLib) return pdfjsLib;
  if (pdfjsLoading) return pdfjsLoading;
  pdfjsLoading = import("pdfjs-dist").then((mod) => {
    const pdfjs = mod;
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
    pdfjsLib = pdfjs;
    return pdfjs;
  });
  return pdfjsLoading;
}

/**
 * Small LRU cache (max 2 PDFs) so all thumbnails of a 200+ page, 33MB+ PDF
 * share ONE parsed PDFDocumentProxy instead of cloning 33MB per thumbnail.
 */
interface CachedDocEntry {
  key: ArrayBuffer;
  promise: Promise<PDFDocumentProxy>;
  doc: PDFDocumentProxy | null;
}

const MAX_CACHED_DOCS = 2;
const docCache: CachedDocEntry[] = [];

function getSharedPdfDoc(pdfData: ArrayBuffer): Promise<PDFDocumentProxy> {
  const existingIdx = docCache.findIndex((e) => e.key === pdfData);
  if (existingIdx !== -1) {
    const [entry] = docCache.splice(existingIdx, 1);
    docCache.push(entry);
    return entry.promise;
  }

  // Evict oldest cached document to free worker & buffer memory
  while (docCache.length >= MAX_CACHED_DOCS) {
    const evicted = docCache.shift();
    if (evicted) {
      if (evicted.doc) {
        void evicted.doc.destroy();
      } else {
        void evicted.promise.then((d) => d.destroy()).catch(() => {});
      }
    }
  }

  const rawPromise = (async () => {
    const pdfjs = await getPdfjs();
    // Copy once for the PDF.js worker (which transfers/detaches its input)
    const copy = new Uint8Array(pdfData.slice(0));
    return pdfjs.getDocument({ data: copy }).promise;
  })();

  const entry: CachedDocEntry = {
    key: pdfData,
    doc: null,
    promise: rawPromise,
  };

  rawPromise.then(
    (doc) => {
      entry.doc = doc;
    },
    () => {
      const idx = docCache.indexOf(entry);
      if (idx !== -1) docCache.splice(idx, 1);
    },
  );

  docCache.push(entry);
  return entry.promise;
}

/** Limit concurrent canvas renders to avoid main-thread & GPU memory spikes */
const MAX_CONCURRENT_RENDERS = 3;
let activeRenders = 0;
const renderWaiters: (() => void)[] = [];

function acquireRenderSlot(): Promise<void> {
  if (activeRenders < MAX_CONCURRENT_RENDERS) {
    activeRenders += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    renderWaiters.push(() => {
      activeRenders += 1;
      resolve();
    });
  });
}

function releaseRenderSlot() {
  activeRenders = Math.max(0, activeRenders - 1);
  const next = renderWaiters.shift();
  if (next) next();
}

interface PdfPageThumbProps {
  /** Shared ArrayBuffer of the PDF file (must NOT be detached) */
  pdfData: ArrayBuffer;
  /** 1-indexed page number */
  pageNumber: number;
  /** Rotation in degrees (0, 90, 180, 270) added on top of the page's own rotation */
  extraRotation?: number;
  /** Thumbnail width in CSS pixels */
  width?: number;
}

export default function PdfPageThumb({
  pdfData,
  pageNumber,
  extraRotation = 0,
  width = 120,
}: PdfPageThumbProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [inView, setInView] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined",
  );
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  // Lazy-activate rendering only when near viewport
  useEffect(() => {
    if (inView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView || !pdfData || pdfData.byteLength === 0) return;
    let cancelled = false;
    let renderTask: RenderTask | null = null;
    let slotAcquired = false;

    const render = async () => {
      setLoading(true);
      setFailed(false);
      try {
        await acquireRenderSlot();
        slotAcquired = true;
        if (cancelled) return;

        const doc = await getSharedPdfDoc(pdfData);
        if (cancelled) return;

        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        // Cap DPR to 1.5 for thumbnails to keep canvas memory low on large PDFs
        const DPR =
          typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
        const baseVp = page.getViewport({ scale: 1 });
        const scale = (width / baseVp.width) * DPR;
        const viewport = page.getViewport({
          scale,
          rotation: (baseVp.rotation + extraRotation) % 360,
        });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));
        canvas.style.width = `${Math.round(viewport.width / DPR)}px`;
        canvas.style.height = `${Math.round(viewport.height / DPR)}px`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (!cancelled) setLoading(false);

        page.cleanup();
      } catch (err) {
        // Ignore intentional cancellations when scrolling/rotating quickly
        const isCancel =
          err instanceof Error && err.name === "RenderingCancelledException";
        if (!cancelled && !isCancel) {
          setLoading(false);
          setFailed(true);
        }
      } finally {
        if (slotAcquired) {
          releaseRenderSlot();
          slotAcquired = false;
        }
      }
    };

    void render();
    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // already finished
        }
      }
    };
  }, [inView, pdfData, pageNumber, extraRotation, width]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-lg bg-slate-100"
      style={{ width }}
    >
      {loading && !failed && (
        <div
          className="flex items-center justify-center rounded-lg bg-slate-100"
          style={{ width, height: Math.round(width * 1.414) }}
        >
          <LoaderCircle size={18} className="animate-spin text-slate-400" />
        </div>
      )}
      {failed && (
        <div
          className="flex flex-col items-center justify-center gap-1 rounded-lg bg-slate-100 text-[10px] text-slate-400"
          style={{ width, height: Math.round(width * 1.414) }}
        >
          <span className="text-lg">📄</span>
          <span>Hal. {pageNumber}</span>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={`block rounded-lg shadow-xs transition-opacity duration-200 ${
          loading || failed ? "hidden" : "opacity-100"
        }`}
      />
    </div>
  );
}
