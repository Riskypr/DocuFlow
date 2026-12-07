"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Grid2x2,
  LayoutGrid,
  Lock,
  Mail,
  Maximize2,
  MessageCircle,
  Minimize2,
  PlusCircle,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { formatFileSize, saveBlob } from "@/lib/pdf-utils";
import PdfPageThumb from "./PdfPageThumb";
import type { ProcessedResult } from "./types";

interface ResultPreviewViewProps {
  result: ProcessedResult;
  onReset: () => void;
  onBackToTool: () => void;
}

export default function ResultPreviewView({
  result,
  onReset,
  onBackToTool,
}: ResultPreviewViewProps) {
  const [previewMode, setPreviewMode] = useState<"single" | "grid">("single");
  const [currentPage, setCurrentPage] = useState(1);
  const [gridPage, setGridPage] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [shareNote, setShareNote] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const isPdf = result.blob.type === "application/pdf" && !!result.pdfBuffer;
  const isImage = result.blob.type.startsWith("image/");
  const isZip = !isPdf && !isImage && !!result.zipEntries;
  const totalPages = result.pageCount ?? 1;
  const GRID_PER_PAGE = 24;
  const totalGridPages = Math.max(1, Math.ceil(totalPages / GRID_PER_PAGE));
  const safeGridPage = Math.min(gridPage, totalGridPages);
  const gridStartPage = (safeGridPage - 1) * GRID_PER_PAGE + 1;
  const gridEndPage = Math.min(totalPages, safeGridPage * GRID_PER_PAGE);

  useEffect(() => {
    if (!isImage) return;
    const url = URL.createObjectURL(result.blob);
    const frame = requestAnimationFrame(() => setImageUrl(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [isImage, result.blob]);

  const savedBytes =
    result.originalSize && result.originalSize > result.blob.size
      ? result.originalSize - result.blob.size
      : 0;
  const savedPct =
    result.originalSize && savedBytes > 0
      ? Math.round((savedBytes / result.originalSize) * 100)
      : 0;

  const formatLabel = isZip ? "ZIP" : isImage ? "Gambar" : "PDF";
  const countLabel = isZip
    ? `${result.zipEntries?.length ?? 0} Berkas PDF`
    : isImage
      ? "1 Gambar"
      : `${totalPages} Halaman`;

  const handleDownload = () => {
    saveBlob(result.blob, result.fileName);
    setDownloaded(true);
  };

  const handleShare = async () => {
    // Build the File first (synchronous, before any await) to stay in the user gesture chain
    const shareFile = new File([result.blob], result.fileName, { type: result.blob.type });
    const canWebShare =
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [shareFile] });

    if (canWebShare) {
      try {
        await navigator.share({
          title: result.fileName,
          text: "Dokumen diproses menggunakan DocuFlow",
          files: [shareFile],
        });
        return;
      } catch {
        // User cancelled native share sheet — do nothing
        return;
      }
    }

    // Fallback: copy download link or trigger download
    try {
      const url = URL.createObjectURL(result.blob);
      await navigator.clipboard.writeText(url);
      setShareNote("Link sesi berkas disalin ke clipboard!");
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      saveBlob(result.blob, result.fileName);
      setShareNote("Browser tidak mendukung berbagi langsung — berkas telah diunduh.");
    }
  };

  const handleChannelShare = (channel: "whatsapp" | "telegram" | "email" | "open") => {
    if (channel === "open") {
      const url = URL.createObjectURL(result.blob);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return;
    }

    saveBlob(result.blob, result.fileName);
    const text = encodeURIComponent(
      `Saya mengirim berkas "${result.fileName}" (${formatFileSize(result.blob.size)}) yang diproses via DocuFlow.`,
    );
    if (channel === "whatsapp") {
      window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
      setShareNote("Berkas diunduh — lampirkan file di WhatsApp yang terbuka.");
    } else if (channel === "telegram") {
      window.open(`https://t.me/share/url?url=&text=${text}`, "_blank", "noopener,noreferrer");
      setShareNote("Berkas diunduh — lampirkan file di Telegram yang terbuka.");
    } else {
      const subject = encodeURIComponent(`Dokumen: ${result.fileName}`);
      window.location.href = `mailto:?subject=${subject}&body=${text}`;
      setShareNote("Berkas diunduh — lampirkan file di aplikasi email Anda.");
    }
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Top Status & Heading */}
      <div className="text-center lg:flex lg:items-end lg:justify-between lg:text-left">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 lg:bg-[#DCFCE7] lg:text-[#059669]">
            <CheckCircle2 size={13} className="lg:hidden" />
            <span className="hidden h-1.5 w-1.5 rounded-full bg-[#059669] lg:inline-block" />
            Berhasil Diproses • Siap Diunduh
          </span>
          <h1 className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#0F172A] lg:text-[32px] lg:leading-tight">
            Dokumen Anda Siap!
          </h1>
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-[#64748B] lg:hidden">
            Berkas telah selesai diproses secara lokal. Periksa pratinjau di bawah sebelum
            mengunduh.
          </p>
        </div>

        <p className="hidden items-center gap-1.5 text-xs font-medium text-[#64748B] lg:inline-flex">
          <Clock size={14} className="text-[#059669]" />
          Diproses secara lokal di browser Anda
        </p>
      </div>

      {/* Mobile-only Document Summary Card (above preview) */}
      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#FFE4E6] text-[#B91C1C]">
              {isZip ? <FileArchive size={22} /> : <FileText size={22} />}
              <span className="absolute -bottom-1 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[8px] font-extrabold text-white uppercase">
                Selesai
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold tracking-wider text-[#B91C1C] uppercase">
                {result.badgeLabel}
              </p>
              <p className="truncate text-sm font-extrabold text-[#0F172A]">{result.fileName}</p>
              <p className="text-[11px] text-slate-400">Dibuat baru saja • Siap cetak &amp; kirim</p>
            </div>
          </div>

          <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
            {savedPct > 0 ? `-${savedPct}% Hemat` : "Optimal"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#F8FAFF] p-3">
            <p className="text-[10px] font-medium text-slate-500">Ukuran Akhir</p>
            <p className="mt-0.5 flex items-baseline gap-1.5 text-base font-extrabold text-[#0F172A]">
              <span>{formatFileSize(result.blob.size)}</span>
              {savedBytes > 0 && result.originalSize && (
                <span className="text-[11px] font-semibold text-slate-400 line-through">
                  {formatFileSize(result.originalSize)}
                </span>
              )}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8FAFF] p-3">
            <p className="text-[10px] font-medium text-slate-500">
              {isZip ? "Jumlah Berkas" : "Jumlah Halaman"}
            </p>
            <p className="mt-0.5 text-base font-extrabold text-[#0F172A]">{countLabel}</p>
          </div>

          <div className="rounded-xl bg-[#F8FAFF] p-3">
            <p className="text-[10px] font-medium text-slate-500">Kualitas Teks</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-emerald-700">
              <CheckCircle2 size={13} /> 100% Terjaga
            </p>
          </div>

          <div className="rounded-xl bg-[#F8FAFF] p-3">
            <p className="text-[10px] font-medium text-slate-500">Pemrosesan</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs font-extrabold text-slate-700">
              <Lock size={12} /> 100% Lokal
            </p>
          </div>
        </div>
      </section>

      {/* Main 2-Column Desktop Grid (7/5), single column on Mobile */}
      <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
        {/* Left Column (7/12): Pratinjau Lembar — rendered ONCE for both mobile & desktop */}
        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xs lg:col-span-7 lg:border-slate-200/70">
          {/* Preview Header Bar */}
          <div className="flex items-center justify-between gap-2 p-4 pb-3 lg:border-b lg:border-slate-100 lg:px-5 lg:py-3.5">
            <div className="flex items-center gap-2.5">
              <LayoutGrid size={16} className="text-[#B91C1C] lg:hidden" />
              <span className="hidden h-8 w-8 place-items-center rounded-lg bg-[#FFF1F2] text-[#E11D48] lg:grid">
                <FileText size={16} />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">Pratinjau Lembar</h2>
                <p className="hidden text-[11px] text-[#64748B] lg:block">
                  {isPdf ? `Halaman ${currentPage} dari ${totalPages}` : countLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isPdf && totalPages > 1 && (
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("single")}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${
                      previewMode === "single"
                        ? "bg-white text-[#0F172A] shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="lg:hidden">Satu</span>
                    <span className="hidden lg:inline">Alir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("grid")}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition-colors ${
                      previewMode === "grid"
                        ? "bg-white text-[#0F172A] shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Grid2x2 size={11} className="lg:hidden" /> Grid {totalPages}
                  </button>
                </div>
              )}

              {isPdf && previewMode === "single" && (
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  title={zoomed ? "Perkecil pratinjau" : "Perbesar pratinjau"}
                  className="hidden h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 lg:grid"
                >
                  {zoomed ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Preview Body */}
          <div className="px-4 pb-4 lg:p-0">
            {/* PDF Preview */}
            {isPdf && result.pdfBuffer && (
              <>
                {previewMode === "single" ? (
                  <div>
                    <div className="relative flex justify-center overflow-auto rounded-2xl bg-[#F4F7FF] p-4 lg:min-h-[500px] lg:items-center lg:rounded-none lg:p-7">
                      <button
                        type="button"
                        onClick={() => setZoomed((z) => !z)}
                        title={zoomed ? "Perkecil pratinjau" : "Perbesar pratinjau"}
                        className="absolute top-3 right-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-slate-900/80 text-white shadow-sm hover:bg-slate-900 lg:hidden"
                      >
                        {zoomed ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                      </button>
                      <div className="overflow-hidden rounded-xl bg-white shadow-md">
                        <PdfPageThumb
                          pdfData={result.pdfBuffer}
                          pageNumber={currentPage}
                          width={zoomed ? 460 : 320}
                        />
                      </div>
                    </div>

                    {totalPages > 1 && (
                      <div className="mt-3 flex items-center justify-between px-2 lg:mt-0 lg:border-t lg:border-slate-100 lg:bg-white lg:px-5 lg:py-3.5">
                        <button
                          type="button"
                          disabled={currentPage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          aria-label="Halaman sebelumnya"
                          className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 lg:border-0 lg:px-2"
                        >
                          <ChevronLeft size={16} />
                          <span className="hidden lg:inline">Sebelumnya</span>
                        </button>
                        <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          Halaman {currentPage} dari {totalPages}
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 lg:hidden" />
                        </p>
                        <button
                          type="button"
                          disabled={currentPage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          aria-label="Halaman berikutnya"
                          className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 lg:border-0 lg:px-2"
                        >
                          <span className="hidden lg:inline">Berikutnya</span>
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 lg:p-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {Array.from(
                        { length: gridEndPage - gridStartPage + 1 },
                        (_, idx) => gridStartPage + idx,
                      ).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => {
                            setCurrentPage(pageNum);
                            setPreviewMode("single");
                          }}
                          className="flex flex-col items-center rounded-xl border border-slate-100 bg-[#F8FAFF] p-2 hover:border-[#E11D48]/40"
                        >
                          <PdfPageThumb
                            pdfData={result.pdfBuffer!}
                            pageNumber={pageNum}
                            width={130}
                          />
                          <span className="mt-1.5 text-[10px] font-bold text-slate-600">
                            Halaman {pageNum}
                          </span>
                        </button>
                      ))}
                    </div>
                    {totalGridPages > 1 && (
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          disabled={safeGridPage <= 1}
                          onClick={() => setGridPage((g) => Math.max(1, g - 1))}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ChevronLeft size={14} /> Sebelumnya
                        </button>
                        <span className="text-[11px] font-bold text-slate-600">
                          Hal. {gridStartPage}–{gridEndPage} / {totalPages}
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
                  </div>
                )}
              </>
            )}

            {/* Image Preview */}
            {isImage && imageUrl && (
              <div className="flex justify-center rounded-2xl bg-[#F4F7FF] p-4 lg:min-h-[460px] lg:items-center lg:rounded-none lg:p-7">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={`Pratinjau ${result.fileName}`}
                  className="max-h-96 rounded-xl object-contain shadow-md lg:max-h-[460px]"
                />
              </div>
            )}

            {/* ZIP Contents Preview */}
            {isZip && result.zipEntries && (
              <div className="max-h-72 space-y-2 overflow-y-auto rounded-2xl bg-[#F4F7FF] p-3 lg:max-h-[460px] lg:rounded-none lg:p-5">
                {result.zipEntries.map((entry) => (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs shadow-2xs"
                  >
                    <span className="flex items-center gap-2 truncate font-bold text-slate-800">
                      <FileText size={14} className="shrink-0 text-[#E11D48]" />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-500">
                      {formatFileSize(entry.size)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Column (5/12 on Desktop — Sticky): Summary + Download + Share + Reset */}
        <aside className="hidden space-y-4 lg:col-span-5 lg:sticky lg:top-24 lg:block">
          {/* Card 1: File Summary & Download */}
          <section className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#FFF1F2] text-[#E11D48]">
                  {isZip ? <FileArchive size={20} /> : <FileText size={20} />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#0F172A]">
                    {result.fileName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {formatLabel} • {countLabel}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10px] font-extrabold text-[#059669]">
                {savedPct > 0 ? `-${savedPct}% Hemat` : "Optimal"}
              </span>
            </div>

            {/* Size Comparison Panel */}
            <div className="flex items-center justify-between rounded-xl bg-[#F4F7FF] px-4 py-3.5">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Ukuran Akhir
                </p>
                <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#0F172A]">
                  {formatFileSize(result.blob.size)}
                </p>
              </div>
              {result.originalSize && (
                <div className="text-right">
                  <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    Ukuran Awal
                  </p>
                  <p
                    className={`mt-1 text-sm font-bold text-slate-400 ${
                      savedBytes > 0 ? "line-through" : ""
                    }`}
                  >
                    {formatFileSize(result.originalSize)}
                  </p>
                </div>
              )}
            </div>

            {/* Trust indicators */}
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#059669]" />
                Kualitas Teks 100% Terjaga
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock size={13} className="text-[#1D4ED8]" />
                100% Lokal di Browser
              </span>
            </div>

            {/* Primary Download CTA */}
            <button
              type="button"
              onClick={handleDownload}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-5 text-sm font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C]"
            >
              {downloaded ? <Check size={17} /> : <Download size={17} />}
              <span>
                {downloaded ? "Unduh Lagi" : "Unduh Dokumen Sekarang"} (
                {formatFileSize(result.blob.size)})
              </span>
            </button>

            {/* Secondary Action Pair */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onBackToTool}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F4F7FF] px-3 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E8EEFF]"
              >
                <ArrowLeft size={14} /> Ubah Pengaturan
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F4F7FF] px-3 text-xs font-bold text-[#0F172A] transition-colors hover:bg-[#E8EEFF]"
              >
                <Share2 size={14} /> Bagikan Berkas
              </button>
            </div>
          </section>

          {/* Card 2: Bagikan Berkas & Aksi Cepat */}
          <section className="space-y-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#0F172A]">Bagikan Berkas</h3>
              <Share2 size={15} className="text-slate-500" />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F4F7FF] px-3 py-2">
              <span className="truncate text-xs font-medium text-slate-600">
                {result.fileName}
              </span>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0F172A] shadow-2xs transition-colors hover:bg-slate-50"
              >
                Salin / Bagikan
              </button>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold text-[#64748B]">Bagikan Langsung</p>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleChannelShare("whatsapp")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#F8FAFC] py-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:bg-emerald-50"
                >
                  <MessageCircle size={16} className="text-[#059669]" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChannelShare("telegram")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#F8FAFC] py-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:bg-sky-50"
                >
                  <Send size={16} className="text-[#0284C7]" />
                  <span>Telegram</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChannelShare("email")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#F8FAFC] py-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:bg-rose-50"
                >
                  <Mail size={16} className="text-[#E11D48]" />
                  <span>Surel</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleChannelShare("open")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#F8FAFC] py-3 text-[11px] font-bold text-[#0F172A] transition-colors hover:bg-slate-100"
                >
                  <ExternalLink size={16} className="text-slate-700" />
                  <span>Buka Tab</span>
                </button>
              </div>
            </div>

            {shareNote && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-[11px] font-semibold text-emerald-700">
                {shareNote}
              </p>
            )}
          </section>

          {/* Bottom Action: Proses Berkas Lainnya */}
          <button
            type="button"
            onClick={onReset}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white text-xs font-bold text-[#0F172A] shadow-xs transition-colors hover:bg-slate-50"
          >
            <PlusCircle size={15} /> Proses Berkas Lainnya
          </button>
        </aside>
      </div>

      {/* Mobile-only Download CTA & Secondary Actions */}
      <div className="space-y-2.5 lg:hidden">
        <button
          type="button"
          onClick={handleDownload}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#D91B24] px-6 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition-all hover:bg-[#B8141C]"
        >
          {downloaded ? <Check size={18} /> : <Download size={18} />}
          <span>
            {downloaded ? "Unduh Lagi" : "Unduh Dokumen Sekarang"} (
            {formatFileSize(result.blob.size)})
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50"
          >
            <Share2 size={15} /> Bagikan Berkas
          </button>
          <button
            type="button"
            onClick={onBackToTool}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 shadow-xs hover:bg-slate-50"
          >
            <ArrowLeft size={15} /> Ubah Pengaturan
          </button>
        </div>

        {shareNote && (
          <p className="text-center text-[11px] font-medium text-emerald-700">{shareNote}</p>
        )}
      </div>

      {/* Mobile-only Privacy & Process Another */}
      <section className="rounded-2xl bg-[#EFF4FF] p-4 text-center lg:hidden">
        <div className="flex items-start gap-2.5 text-left">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
          <p className="text-[11px] leading-relaxed text-slate-600">
            Demi privasi dan keamanan Anda, seluruh pemrosesan terjadi{" "}
            <strong className="text-slate-800">100% di memori browser Anda</strong> dan tidak
            pernah disimpan di server mana pun.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#B91C1C] hover:underline"
        >
          <RotateCcw size={13} /> Proses Berkas Lainnya
        </button>
      </section>
    </div>
  );
}
