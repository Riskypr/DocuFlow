"use client";

import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument, degrees } from "pdf-lib";
import {
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  createZipBlob,
  formatFileSize,
  parsePageRanges,
} from "@/lib/pdf-utils";
import PdfPageThumb from "./PdfPageThumb";
import type { ProcessedResult } from "./types";

interface ExtractRotateViewProps {
  initialFile?: File | null;
  onPreview: (result: ProcessedResult) => void;
}

interface PageState {
  pageNumber: number;
  selected: boolean;
  rotation: number;
}

const PAGES_PER_VIEW = 24;

function yieldToMain() {
  return new Promise<void>((resolve) => window.setTimeout(resolve, 0));
}

function toExactArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  if (bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength) {
    return bytes.buffer as ArrayBuffer;
  }
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

export default function ExtractRotateView({
  initialFile,
  onPreview,
}: ExtractRotateViewProps) {
  const [file, setFile] = useState<File | null>(null);
  /** Shared ArrayBuffer reused for thumbnails and pdf-lib operations */
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [pages, setPages] = useState<PageState[]>([]);
  const [gridPage, setGridPage] = useState(1);
  const [mode, setMode] = useState<"extract" | "remove">("extract");
  const [outputFormat, setOutputFormat] = useState<"single" | "zip">("single");
  const [rangeInput, setRangeInput] = useState("");
  const [loadingFile, setLoadingFile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPdfFile = async (pdfFile: File) => {
    setError("");
    setNotice("");
    setLoadingFile(true);
    try {
      const buffer = await pdfFile.arrayBuffer();
      const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setFile(pdfFile);
      setPdfBuffer(buffer);
      setGridPage(1);
      setPages(
        Array.from({ length: count }, (_, idx) => ({
          pageNumber: idx + 1,
          selected: idx < Math.min(4, count),
          rotation: 0,
        })),
      );
      setRangeInput(count > 1 ? `1-${Math.min(4, count)}` : "1");
    } catch {
      setError("PDF tidak bisa dibaca. Pastikan file tidak rusak atau dilindungi kata sandi.");
    } finally {
      setLoadingFile(false);
    }
  };

  useEffect(() => {
    if (!initialFile) return;
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (active) setLoadingFile(true);
        return initialFile.arrayBuffer();
      })
      .then((buf) =>
        PDFDocument.load(buf, { ignoreEncryption: true }).then((doc) => ({ buf, doc })),
      )
      .then(({ buf, doc }) => {
        if (!active) return;
        const count = doc.getPageCount();
        setFile(initialFile);
        setPdfBuffer(buf);
        setGridPage(1);
        setPages(
          Array.from({ length: count }, (_, idx) => ({
            pageNumber: idx + 1,
            selected: idx < Math.min(4, count),
            rotation: 0,
          })),
        );
        setRangeInput(count > 1 ? `1-${Math.min(4, count)}` : "1");
      })
      .catch(() => {
        if (active)
          setError("PDF tidak bisa dibaca. Pastikan file tidak rusak atau dilindungi kata sandi.");
      })
      .finally(() => {
        if (active) setLoadingFile(false);
      });
    return () => { active = false; };
  }, [initialFile]);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (accepted) => {
      if (accepted[0]) void loadPdfFile(accepted[0]);
    },
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    noClick: true,
  });

  const selectedCount = pages.filter((p) => p.selected).length;

  const togglePage = (pageNumber: number) =>
    setPages((prev) =>
      prev.map((p) => (p.pageNumber === pageNumber ? { ...p, selected: !p.selected } : p)),
    );

  const rotatePage = (pageNumber: number) =>
    setPages((prev) =>
      prev.map((p) =>
        p.pageNumber === pageNumber ? { ...p, rotation: (p.rotation + 90) % 360 } : p,
      ),
    );

  const rotateSelectedOrAll = () => {
    const hasSelection = selectedCount > 0;
    setPages((prev) =>
      prev.map((p) =>
        !hasSelection || p.selected ? { ...p, rotation: (p.rotation + 90) % 360 } : p,
      ),
    );
  };

  const selectAll = () => {
    const allSelected = pages.every((p) => p.selected);
    setPages((prev) => prev.map((p) => ({ ...p, selected: !allSelected })));
  };

  const resetAll = () => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: false, rotation: 0 })));
    setRangeInput("");
  };

  const applyRange = () => {
    if (!pages.length) return;
    setError("");
    try {
      const indices = new Set(parsePageRanges(rangeInput, pages.length));
      setPages((prev) => prev.map((p, idx) => ({ ...p, selected: indices.has(idx) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Format rentang halaman tidak valid.");
    }
  };

  const handleSaveRotationOnly = async () => {
    if (!file) return;
    setError(""); setNotice(""); setBusy(true); setProgressText("Menyimpan rotasi...");
    try {
      const sourceBytes = pdfBuffer ?? (await file.arrayBuffer());
      const doc = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
      doc.getPages().forEach((page, idx) => {
        const rot = pages[idx]?.rotation ?? 0;
        if (rot !== 0)
          page.setRotation(degrees((page.getRotation().angle + rot) % 360));
      });
      const bytes = await doc.save();
      const outName = `${file.name.replace(/\.pdf$/i, "")}-rotasi.pdf`;
      const outBuffer = toExactArrayBuffer(bytes);
      const blob = new Blob([outBuffer], { type: "application/pdf" });
      onPreview({
        id: `${Date.now()}`,
        fileName: outName,
        badgeLabel: "PDF Diputar",
        actionLabel: "Diputar",
        blob,
        pdfBuffer: outBuffer,
        pageCount: doc.getPageCount(),
        originalSize: file.size,
        sourceView: "extract-rotate",
      });
    } catch {
      setError("Gagal menyimpan rotasi halaman.");
    } finally {
      setBusy(false);
      setProgressText("");
    }
  };

  const handleExtract = async () => {
    if (!file) return;
    setError(""); setNotice("");

    const targetPages =
      mode === "extract"
        ? pages.filter((p) => p.selected)
        : pages.filter((p) => !p.selected);

    if (targetPages.length === 0) {
      setError(
        mode === "extract"
          ? "Pilih setidaknya 1 halaman untuk diekstrak."
          : "Tidak ada halaman tersisa jika semua halaman dihapus.",
      );
      return;
    }

    setBusy(true);
    setProgressText("Memuat dokumen...");
    try {
      const sourceBytes = pdfBuffer ?? (await file.arrayBuffer());
      const source = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
      const baseName = file.name.replace(/\.pdf$/i, "");

      if (outputFormat === "single") {
        const outDoc = await PDFDocument.create();
        const CHUNK_SIZE = 40;
        for (let start = 0; start < targetPages.length; start += CHUNK_SIZE) {
          const chunk = targetPages.slice(start, start + CHUNK_SIZE);
          const indices = chunk.map((p) => p.pageNumber - 1);
          const copied = await outDoc.copyPages(source, indices);
          copied.forEach((page, i) => {
            const rot = chunk[i].rotation;
            if (rot !== 0)
              page.setRotation(degrees((page.getRotation().angle + rot) % 360));
            outDoc.addPage(page);
          });
          if (targetPages.length > CHUNK_SIZE) {
            setProgressText(
              `Menyalin ${Math.min(start + CHUNK_SIZE, targetPages.length)} / ${targetPages.length} hal...`,
            );
            await yieldToMain();
          }
        }
        setProgressText("Menyusun berkas PDF...");
        await yieldToMain();
        const bytes = await outDoc.save();
        const outName = `${baseName}-ekstrak.pdf`;
        const outBuffer = toExactArrayBuffer(bytes);
        const blob = new Blob([outBuffer], { type: "application/pdf" });
        onPreview({
          id: `${Date.now()}`,
          fileName: outName,
          badgeLabel: "Hasil Ekstrak PDF",
          actionLabel: "Diekstrak",
          blob,
          pdfBuffer: outBuffer,
          pageCount: outDoc.getPageCount(),
          originalSize: file.size,
          sourceView: "extract-rotate",
        });
      } else {
        const zipEntries: { name: string; data: Uint8Array }[] = [];
        for (let i = 0; i < targetPages.length; i++) {
          const tp = targetPages[i];
          const singleDoc = await PDFDocument.create();
          const [copied] = await singleDoc.copyPages(source, [tp.pageNumber - 1]);
          if (tp.rotation !== 0)
            copied.setRotation(degrees((copied.getRotation().angle + tp.rotation) % 360));
          singleDoc.addPage(copied);
          const bytes = await singleDoc.save();
          zipEntries.push({ name: `${baseName}-halaman-${tp.pageNumber}.pdf`, data: bytes });
          if ((i + 1) % 5 === 0 || i + 1 === targetPages.length) {
            setProgressText(`Memproses ${i + 1} / ${targetPages.length} hal...`);
            await yieldToMain();
          }
        }
        setProgressText("Membuat arsip ZIP...");
        await yieldToMain();
        const zipBlob = createZipBlob(zipEntries);
        const outName = `${baseName}-halaman.zip`;
        onPreview({
          id: `${Date.now()}`,
          fileName: outName,
          badgeLabel: "Arsip Halaman ZIP",
          actionLabel: "Diekstrak",
          blob: zipBlob,
          zipEntries: zipEntries.map((e) => ({ name: e.name, size: e.data.byteLength })),
          originalSize: file.size,
          sourceView: "extract-rotate",
        });
      }
    } catch {
      setError("Gagal mengekstrak halaman PDF.");
    } finally {
      setBusy(false);
      setProgressText("");
    }
  };

  const totalGridPages = Math.max(1, Math.ceil(pages.length / PAGES_PER_VIEW));
  const safeGridPage = Math.min(gridPage, totalGridPages);
  const pageStartIdx = (safeGridPage - 1) * PAGES_PER_VIEW;
  const visiblePages = pages.slice(pageStartIdx, pageStartIdx + PAGES_PER_VIEW);

  const outputCount = mode === "extract" ? selectedCount : pages.length - selectedCount;
  const estimatedOutputBytes =
    file && pages.length > 0 ? Math.round((file.size / pages.length) * outputCount) : 0;

  return (
    <div className="space-y-5">
      {/* Shared hidden dropzone input */}
      <input {...getInputProps()} />

      {/* Header Row — Mobile stacked, Desktop with file pill + mode segmented control */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <span className="hidden items-center gap-1.5 text-[11px] font-bold text-[#E11D48] lg:inline-flex">
            <Scissors size={12} /> Alat PDF &amp; Foto
          </span>
          <h1 className="text-[24px] font-extrabold tracking-tight text-[#0F172A] leading-tight lg:mt-1 lg:text-[28px]">
            Ekstrak &amp; Putar Halaman
          </h1>
          <p className="mt-1 text-[12px] leading-relaxed text-[#64748B] sm:text-[13px] lg:hidden">
            Pilih halaman yang ingin disimpan terpisah, atau putar orientasi halaman sesuai
            kebutuhan.
          </p>

          {/* Desktop Active File Pill under title */}
          {file && (
            <div className="mt-2.5 hidden items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs shadow-2xs lg:inline-flex">
              <FileText size={14} className="shrink-0 text-[#E11D48]" />
              <span className="max-w-xs truncate font-bold text-[#0F172A]">{file.name}</span>
              <span className="text-[#64748B]">
                ({pages.length} Halaman • {formatFileSize(file.size)})
              </span>
              <button
                type="button"
                onClick={open}
                className="ml-1 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
              >
                <RefreshCw size={10} /> Ganti
              </button>
            </div>
          )}
        </div>

        {/* Desktop Mode Switcher (Top Right) */}
        {file && (
          <div className="hidden shrink-0 items-center rounded-xl bg-[#F1F5F9] p-1 lg:inline-flex">
            <button
              type="button"
              onClick={() => setMode("extract")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                mode === "extract"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Ekstrak
            </button>
            <button
              type="button"
              onClick={() => setMode("remove")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                mode === "remove"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Hapus Pilihan
            </button>
          </div>
        )}
      </div>

      {/* Dropzone when no file, or Mobile Active File Banner */}
      <div
        {...getRootProps()}
        className={`rounded-2xl border bg-white p-4 shadow-xs transition-colors ${
          file ? "lg:hidden" : "lg:p-6"
        } ${isDragActive ? "border-[#B91C1C] bg-red-50/40" : "border-slate-100 lg:border-slate-200/70"}`}
      >
        {!file ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center lg:py-12">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#FFE4E6] text-[#B91C1C] lg:h-14 lg:w-14 lg:rounded-2xl lg:text-[#E11D48]">
              {loadingFile ? (
                <LoaderCircle size={24} className="animate-spin" />
              ) : (
                <UploadCloud size={24} />
              )}
            </span>
            <p className="mt-3 text-sm font-bold text-slate-900 lg:text-base lg:font-extrabold">
              {loadingFile
                ? "Membaca berkas PDF..."
                : isDragActive
                  ? "Lepaskan PDF di sini"
                  : "Pilih file PDF untuk diatur"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {loadingFile
                ? "Mohon tunggu, dokumen besar sedang dianalisis di browser"
                : "Lihat semua halaman, putar orientasi, dan ekstrak halaman pilihan"}
            </p>
            <button
              type="button"
              disabled={loadingFile}
              onClick={open}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#B91C1C] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#991B1B] disabled:opacity-50 lg:rounded-xl lg:bg-[#E11D48] lg:px-6 lg:hover:bg-[#BE123C]"
            >
              {loadingFile ? "Memuat..." : "Pilih File PDF"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#FFE4E6] text-[#B91C1C]">
                  <FileText size={19} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {pages.length} Halaman • {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={open}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw size={12} /> Ganti
              </button>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={rotateSelectedOrAll}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <RotateCw size={13} /> Putar 90°
              </button>
              <button
                type="button"
                onClick={selectAll}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <CheckSquare size={13} /> Pilih Semua
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <RotateCcw size={13} /> Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {file && pdfBuffer && (
        <>
          {/* Mobile Mode Tabs & Range Input */}
          <div className="space-y-3 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-xs lg:hidden">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode("extract")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  mode === "extract"
                    ? "bg-white text-[#B91C1C] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Scissors size={13} /> Ekstrak ({selectedCount} Hal)
              </button>
              <button
                type="button"
                onClick={() => setMode("remove")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  mode === "remove"
                    ? "bg-white text-[#B91C1C] shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Trash2 size={13} /> Hapus Pilihan
              </button>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="Contoh: 1-2, 4-5"
                aria-label="Rentang halaman"
                className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#B91C1C] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={applyRange}
                className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
              >
                Terapkan
              </button>
            </div>
          </div>

          {/* Desktop Horizontal Action Toolbar */}
          <div className="hidden items-center justify-between gap-4 rounded-2xl border border-slate-200/70 bg-white px-4 py-3 shadow-xs lg:flex">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={rotateSelectedOrAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F7FF] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E8EEFF]"
              >
                <RotateCw size={13} className="text-[#E11D48]" /> Putar 90°
              </button>
              <button
                type="button"
                onClick={selectAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F7FF] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E8EEFF]"
              >
                <Check size={13} className="text-[#059669]" /> Pilih Semua
              </button>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F7FF] px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E8EEFF]"
              >
                <RotateCcw size={13} className="text-slate-600" /> Reset
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-[#64748B]">Rentang halaman:</span>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="1-2, 4-5"
                aria-label="Rentang halaman"
                className="h-9 w-44 rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#E11D48] focus:outline-none"
              />
              <button
                type="button"
                onClick={applyRange}
                className="h-9 rounded-xl bg-[#0F172A] px-4 text-xs font-bold text-white transition-colors hover:bg-slate-800"
              >
                Terapkan
              </button>
            </div>
          </div>

          {/* Main 2-Column Workspace on Desktop (8/4), stacked on Mobile */}
          <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
            {/* Left Column (8/12): Paginated Real PDF Thumbnails */}
            <section className="space-y-3 lg:col-span-8">
              <div className="flex items-center justify-between gap-2 lg:hidden">
                <h2 className="text-sm font-extrabold text-[#0F172A]">Pratinjau Halaman</h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {selectedCount} / {pages.length} dipilih
                  {totalGridPages > 1
                    ? ` • Hal. ${pageStartIdx + 1}–${Math.min(pageStartIdx + PAGES_PER_VIEW, pages.length)}`
                    : ""}
                </span>
              </div>

              {totalGridPages > 1 && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 shadow-2xs">
                  <button
                    type="button"
                    disabled={safeGridPage <= 1}
                    onClick={() => setGridPage((g) => Math.max(1, g - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} /> Sebelumnya
                  </button>
                  <span className="text-[11px] font-bold text-slate-600">
                    Bagian {safeGridPage} / {totalGridPages} • Hal. {pageStartIdx + 1}–
                    {Math.min(pageStartIdx + PAGES_PER_VIEW, pages.length)} dari {pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeGridPage >= totalGridPages}
                    onClick={() => setGridPage((g) => Math.min(totalGridPages, g + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Berikutnya <ChevronRight size={14} />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4">
                {visiblePages.map((p) => (
                  <div
                    key={p.pageNumber}
                    className={`group relative flex flex-col rounded-2xl border bg-white p-2.5 pb-3 transition-all lg:p-3 ${
                      p.selected
                        ? "border-[#B91C1C] ring-2 ring-[#B91C1C]/10 lg:border-2 lg:border-[#E11D48] lg:ring-0 lg:shadow-sm"
                        : "border-slate-200/90 hover:border-slate-300 lg:shadow-xs"
                    }`}
                  >
                    {/* Desktop Top Status Bar */}
                    <div className="mb-2.5 hidden items-center justify-between gap-1.5 lg:flex">
                      <button
                        type="button"
                        onClick={() => togglePage(p.pageNumber)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                          p.selected
                            ? "bg-[#DCFCE7] text-[#059669]"
                            : "bg-[#F1F5F9] text-slate-500 hover:bg-slate-200/70"
                        }`}
                      >
                        {p.selected ? <CheckCircle2 size={11} /> : <Circle size={10} />}
                        {p.selected ? "Terpilih" : "Dilewati"}
                      </button>

                      {p.rotation !== 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
                          <RotateCw size={10} /> Hal {p.pageNumber} Rotasi: {p.rotation}°
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-500">
                          Hal {p.pageNumber}
                        </span>
                      )}
                    </div>

                    {/* Mobile Selection Checkbox */}
                    <button
                      type="button"
                      onClick={() => togglePage(p.pageNumber)}
                      aria-label={`Pilih halaman ${p.pageNumber}`}
                      className={`absolute top-2.5 left-2.5 z-10 grid h-5 w-5 place-items-center rounded-full border-2 shadow-xs transition-all lg:hidden ${
                        p.selected
                          ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                          : "border-white bg-white/80 text-transparent hover:border-slate-300"
                      }`}
                    >
                      <Check size={11} strokeWidth={3} />
                    </button>

                    {/* Mobile Page Number Badge */}
                    <span className="absolute top-2.5 right-2.5 z-10 rounded-full bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold text-white lg:hidden">
                      {p.pageNumber}
                    </span>

                    {/* Real PDF Page Thumbnail */}
                    <button
                      type="button"
                      onClick={() => togglePage(p.pageNumber)}
                      className="relative flex items-center justify-center overflow-hidden rounded-xl bg-slate-100 lg:bg-[#F8FAFC] lg:p-2"
                      style={{ minHeight: 140 }}
                      aria-label={`Halaman ${p.pageNumber}`}
                    >
                      <PdfPageThumb
                        pdfData={pdfBuffer}
                        pageNumber={p.pageNumber}
                        extraRotation={p.rotation}
                        width={150}
                      />
                    </button>

                    {/* Footer: Page Label + Rotate Button */}
                    <div className="mt-2 flex items-center justify-between gap-1 lg:mt-3">
                      <div className="min-w-0">
                        <p
                          className={`text-[11px] font-bold leading-none lg:hidden ${
                            p.selected ? "text-[#B91C1C]" : "text-slate-400"
                          }`}
                        >
                          {p.selected ? "Terpilih" : "Dilewati"}
                        </p>
                        {p.rotation !== 0 && (
                          <p className="mt-0.5 text-[10px] text-slate-400 lg:hidden">
                            {p.rotation}°
                          </p>
                        )}
                        <p className="hidden text-xs font-extrabold text-[#0F172A] lg:block">
                          Halaman {p.pageNumber}
                        </p>
                        <p className="mt-0.5 hidden text-[10px] text-[#64748B] lg:block">
                          {p.selected
                            ? mode === "extract"
                              ? "Disertakan dalam hasil"
                              : "Akan dihapus"
                            : mode === "extract"
                              ? "Dilewati"
                              : "Dipertahankan"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => rotatePage(p.pageNumber)}
                        title={`Putar halaman ${p.pageNumber} 90°`}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-[#B91C1C] lg:h-8 lg:w-8 lg:rounded-full lg:border-slate-200/80 lg:text-slate-600 lg:hover:border-rose-200 lg:hover:bg-rose-50 lg:hover:text-[#E11D48]"
                      >
                        <RotateCw size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {totalGridPages > 1 && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-3.5 py-2 shadow-2xs">
                  <button
                    type="button"
                    disabled={safeGridPage <= 1}
                    onClick={() => setGridPage((g) => Math.max(1, g - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} /> Sebelumnya
                  </button>
                  <span className="text-[11px] font-bold text-slate-600">
                    Hal. {pageStartIdx + 1}–
                    {Math.min(pageStartIdx + PAGES_PER_VIEW, pages.length)} dari {pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeGridPage >= totalGridPages}
                    onClick={() => setGridPage((g) => Math.min(totalGridPages, g + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Berikutnya <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </section>

            {/* Right Column (4/12 on desktop): Sticky Output Options + Actions */}
            <aside className="space-y-4 lg:col-span-4 lg:sticky lg:top-24">
              <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs lg:border-slate-200/70 lg:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 lg:text-[16px] lg:font-extrabold">
                    Pilihan Hasil Ekstraksi
                  </h3>
                  <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-bold text-[#059669] lg:hidden">
                    Siap Diproses
                  </span>
                </div>
                <p className="mt-1 hidden text-xs leading-relaxed text-[#64748B] lg:block">
                  Atur format keluaran dokumen setelah halaman dipilih dan diputar.
                </p>

                <div className="mt-3 space-y-2.5 lg:mt-4">
                  {[
                    {
                      value: "single" as const,
                      title: "Gabungkan Menjadi 1 Berkas PDF Baru",
                      sub: "Semua halaman terpilih disatukan secara berurutan.",
                    },
                    {
                      value: "zip" as const,
                      title: "Pisahkan Tiap Halaman Format .ZIP",
                      sub: "Setiap halaman disimpan sebagai PDF terpisah dalam arsip ZIP.",
                    },
                  ].map((opt) => {
                    const active = outputFormat === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setOutputFormat(opt.value)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors lg:p-3.5 ${
                          active
                            ? "border-[#B91C1C]/40 bg-[#FFF5F5] lg:border-2 lg:border-[#E11D48] lg:bg-[#FFF5F7]"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${
                            active
                              ? "border-[#E11D48] bg-[#E11D48]"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{opt.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[#64748B]">
                            {opt.sub}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop Estimated Selection Summary Pill */}
                <div className="mt-4 hidden items-center gap-2 rounded-xl bg-[#F4F7FF] px-3.5 py-2.5 text-xs font-bold text-[#0F172A] lg:flex">
                  <FileText size={15} className="shrink-0 text-[#059669]" />
                  <span>
                    {outputCount} halaman terpilih (Estimasi: ~
                    {formatFileSize(estimatedOutputBytes)})
                  </span>
                </div>

                {/* Desktop Action Buttons inside the right card */}
                <div className="mt-4 hidden space-y-2.5 lg:block">
                  <button
                    type="button"
                    onClick={handleExtract}
                    disabled={busy}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 text-xs font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C] disabled:opacity-50"
                  >
                    {busy ? (
                      <>
                        <LoaderCircle size={16} className="animate-spin" />{" "}
                        {progressText || "Memproses..."}
                      </>
                    ) : (
                      <>
                        <Download size={15} />
                        {mode === "extract" ? "Ekstrak Halaman" : "Simpan Tanpa Pilihan"}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveRotationOnly}
                    disabled={busy}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#F1F5F9] px-4 text-xs font-bold text-[#0F172A] transition-colors hover:bg-slate-200/80 disabled:opacity-50"
                  >
                    <Save size={14} /> Simpan Rotasi Saja
                  </button>
                </div>
              </section>

              {error && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                >
                  <span>{error}</span>
                  <button type="button" onClick={() => setError("")} aria-label="Tutup pesan">
                    <X size={15} />
                  </button>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                >
                  <Check size={16} className="shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Mobile Action Buttons */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
                <button
                  type="button"
                  onClick={handleSaveRotationOnly}
                  disabled={busy}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCw size={16} /> Simpan Rotasi Saja
                </button>
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={busy}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#B91C1C] px-4 text-xs font-bold text-white shadow-md shadow-red-600/20 hover:bg-[#991B1B] disabled:opacity-50"
                >
                  {busy ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />{" "}
                      {progressText || "Memproses..."}
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      {mode === "extract" ? "Ekstrak Halaman" : "Simpan Tanpa Pilihan"}
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
