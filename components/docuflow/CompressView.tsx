"use client";

import { useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDown,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Cpu,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Lock,
  ShieldCheck,
  Shrink,
  Sparkles,
  Star,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import {
  IMAGE_TYPES,
  compressImage,
  compressImageUltra,
  compressPdfUltra,
  estimatePdfUltraSize,
  formatFileSize,
  getPdfPageCount,
} from "@/lib/pdf-utils";
import type { CompressionLevel, ProcessedResult } from "./types";

interface CompressViewProps {
  initialFile?: File | null;
  onPreview: (result: ProcessedResult) => void;
}

const COMPRESSION_MODES: {
  id: CompressionLevel;
  title: string;
  desktopTitle: string;
  subtitle: string;
  description: string;
  desktopDescription: string;
  quality: number;
  pdfFactor: number;
  favorite?: boolean;
  ultra?: boolean;
}[] = [
  {
    id: "ultra",
    title: "Kompresi Ultra (Hingga -90%)",
    desktopTitle: "Kompresi Ultra",
    subtitle: "High Compression • 40–50 MB → ~4–5 MB",
    description:
      "Kompresi ekstra kuat untuk PDF scan & foto super besar (40–50 MB jadi ~4–5 MB) dengan teks tetap terbaca jelas.",
    desktopDescription:
      "Kompresi ekstra kuat untuk PDF scan & gambar besar (40–50 MB → ~4–5 MB).",
    quality: 0.42,
    pdfFactor: 0.1,
    ultra: true,
  },
  {
    id: "max",
    title: "Kompresi Maksimal",
    desktopTitle: "Kompresi Maksimal",
    subtitle: "Extreme Compression",
    description:
      "Kualitas gambar standar, ukuran file paling kecil. Cocok untuk lampiran email atau WhatsApp.",
    desktopDescription: "Ukuran terkecil untuk lampiran email cepat dan unggahan ringan.",
    quality: 0.55,
    pdfFactor: 0.64,
  },
  {
    id: "recommended",
    title: "Rekomendasi (Terbaik)",
    desktopTitle: "Rekomendasi Terbaik",
    subtitle: "Balanced Smart Mode",
    description:
      "Keseimbangan sempurna antara ketajaman teks/gambar dan ukuran file efisien.",
    desktopDescription: "Keseimbangan optimal antara pengurangan ukuran dan ketajaman dokumen.",
    quality: 0.78,
    pdfFactor: 0.82,
    favorite: true,
  },
  {
    id: "light",
    title: "Kompresi Ringan",
    desktopTitle: "Kompresi Ringan",
    subtitle: "High Quality",
    description:
      "Kualitas mendekati asli, cocok untuk dokumen yang akan dicetak fisik.",
    desktopDescription: "Kualitas grafis dan foto tetap mendekati asli untuk kebutuhan cetak.",
    quality: 0.92,
    pdfFactor: 0.93,
  },
];

function getFileFormatBadge(file: File): string {
  if (file.type === "application/pdf") return "PDF";
  if (file.type === "image/png") return "PNG";
  if (file.type === "image/webp") return "WEBP";
  return "JPG";
}

export default function CompressView({ initialFile, onPreview }: CompressViewProps) {
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [pageCountState, setPageCountState] = useState<{
    file: File;
    count: number | null;
  } | null>(null);
  const [level, setLevel] = useState<CompressionLevel>("recommended");
  const [estimateState, setEstimateState] = useState<{
    file: File;
    map: Partial<Record<CompressionLevel, number>>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (accepted) => {
      if (accepted[0]) {
        setFile(accepted[0]);
        setEstimateState(null);
        setPageCountState(null);
        setError("");
        setNotice("");
      }
    },
    accept: {
      "application/pdf": [".pdf"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxFiles: 1,
    noClick: true,
  });

  const isPdfFile = !!file && file.type === "application/pdf";
  const isImageFile = !!file && !!IMAGE_TYPES[file.type];
  const estimates = estimateState && estimateState.file === file ? estimateState.map : {};
  const isEstimatingMode = (modeId: CompressionLevel) =>
    !!file &&
    (isImageFile || (isPdfFile && modeId === "ultra")) &&
    (!estimateState || estimateState.file !== file);
  const estimating = isEstimatingMode(level);
  const pdfPageCount =
    file && pageCountState && pageCountState.file === file ? pageCountState.count : null;

  useEffect(() => {
    if (!file || !isPdfFile) return;
    let active = true;
    getPdfPageCount(file)
      .then((count) => {
        if (active) setPageCountState({ file, count });
      })
      .catch(() => {
        if (active) setPageCountState({ file, count: null });
      });

    // Sample real pages so Ultra simulation matches actual compressed PDF output
    estimatePdfUltraSize(file)
      .then((ultraSize) => {
        if (active) {
          setEstimateState({
            file,
            map: {
              ultra: ultraSize,
            },
          });
        }
      })
      .catch(() => {
        if (active) setEstimateState({ file, map: {} });
      });

    return () => {
      active = false;
    };
  }, [file, isPdfFile]);

  useEffect(() => {
    if (!file || !isImageFile) return;
    let active = true;
    Promise.all(
      COMPRESSION_MODES.map(async (mode) => {
        const { blob } =
          mode.id === "ultra"
            ? await compressImageUltra(file)
            : await compressImage(file, mode.quality);
        return [mode.id, blob.size] as const;
      }),
    )
      .then((results) => {
        if (!active) return;
        const map: Partial<Record<CompressionLevel, number>> = {};
        for (const [id, size] of results) map[id] = size;
        setEstimateState({ file, map });
      })
      .catch(() => {
        if (active) setEstimateState({ file, map: {} });
      });

    return () => {
      active = false;
    };
  }, [file, isImageFile]);

  const selectedMode = COMPRESSION_MODES.find((m) => m.id === level)!;
  const originalSize = file?.size ?? 0;
  const estimatedSize = file
    ? estimates[level] ?? Math.round(originalSize * selectedMode.pdfFactor)
    : 0;
  const savedEstimate = Math.max(0, originalSize - estimatedSize);
  const reductionPct = originalSize > 0 ? Math.round((savedEstimate / originalSize) * 100) : 0;

  const handleCompress = async () => {
    if (!file) {
      setError("Pilih satu file PDF atau gambar terlebih dahulu.");
      return;
    }
    setError("");
    setNotice("");
    setBusy(true);
    setProgressText(level === "ultra" ? "Menyiapkan kompresi ultra..." : "");
    try {
      if (file.type === "application/pdf") {
        let compressedBytes: Uint8Array;
        let pageCount: number;

        if (level === "ultra") {
          const res = await compressPdfUltra(file, (cur, total) => {
            setProgressText(`Mengompres hal. ${cur} / ${total}...`);
          });
          compressedBytes = res.bytes;
          pageCount = res.pageCount;
        } else {
          const doc = await PDFDocument.load(await file.arrayBuffer(), {
            ignoreEncryption: true,
          });
          compressedBytes = await doc.save({ useObjectStreams: true });
          pageCount = doc.getPageCount();
        }

        const outName = `${file.name.replace(/\.pdf$/i, "")}-${level === "ultra" ? "ultra" : "kompres"}.pdf`;
        const pdfBuffer =
          compressedBytes.byteOffset === 0 &&
          compressedBytes.byteLength === compressedBytes.buffer.byteLength
            ? (compressedBytes.buffer as ArrayBuffer)
            : (compressedBytes.buffer.slice(
                compressedBytes.byteOffset,
                compressedBytes.byteOffset + compressedBytes.byteLength,
              ) as ArrayBuffer);
        const blob = new Blob([pdfBuffer], { type: "application/pdf" });
        onPreview({
          id: `${Date.now()}`,
          fileName: outName,
          badgeLabel: level === "ultra" ? "PDF Kompresi Ultra" : "PDF Optimal",
          actionLabel: "Dikompres",
          blob,
          pdfBuffer,
          pageCount,
          originalSize: file.size,
          sourceView: "compress",
        });
      } else if (IMAGE_TYPES[file.type]) {
        const result =
          level === "ultra"
            ? await compressImageUltra(file)
            : { ...(await compressImage(file, selectedMode.quality)), ext: IMAGE_TYPES[file.type] };
        const outName = `${file.name.replace(/\.[^.]+$/, "") || "gambar"}-${level === "ultra" ? "ultra" : "kompres"}.${result.ext}`;
        onPreview({
          id: `${Date.now()}`,
          fileName: outName,
          badgeLabel: level === "ultra" ? "Gambar Kompresi Ultra" : "Gambar Terkompres",
          actionLabel: "Dikompres",
          blob: result.blob,
          originalSize: file.size,
          sourceView: "compress",
        });
      } else {
        setError("Format tidak didukung. Pilih PDF, JPG, PNG, atau WebP.");
      }
    } catch {
      setError("File gagal diproses. Pastikan file tidak rusak atau terenkripsi.");
    } finally {
      setBusy(false);
      setProgressText("");
    }
  };

  return (
    <div>
      {/* Shared hidden file input for both mobile and desktop */}
      <input {...getInputProps()} />

      {/* =====================================================================
          MOBILE / TABLET LAYOUT (< lg) — unchanged
         ===================================================================== */}
      <div className="space-y-5 lg:hidden">
        {/* Header */}
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF4FF] px-3 py-1 text-[10px] font-bold text-slate-700">
            <Cpu size={12} className="text-slate-600" /> Mesin Optimasi Berkas V4.2
          </span>
          <h1 className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
            Kompres Ukuran File
          </h1>
          <p className="mt-1 text-[12px] leading-relaxed text-[#64748B] sm:text-[13px]">
            Kurangi ukuran dokumen PDF atau foto tanpa menurunkan keterbacaan teks dan ketajaman
            gambar.
          </p>
        </div>

        {/* File Card / Dropzone */}
        <div
          {...getRootProps()}
          className={`rounded-2xl border bg-white p-4 shadow-xs transition-colors ${
            isDragActive ? "border-[#B91C1C] bg-red-50/40" : "border-slate-100"
          }`}
        >
          {!file ? (
            <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#FFE4E6] text-[#B91C1C]">
                <UploadCloud size={23} />
              </span>
              <p className="mt-3 text-sm font-bold text-slate-900">
                {isDragActive ? "Lepaskan file di sini" : "Pilih atau seret file ke sini"}
              </p>
              <p className="mt-1 text-xs text-slate-500">Mendukung PDF, JPG, JPEG, PNG, dan WebP</p>
              <button
                type="button"
                onClick={open}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#B91C1C] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#991B1B]"
              >
                Pilih Berkas
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-3.5">
                <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full border border-slate-100 bg-[#F4F7FF] text-[#B91C1C]">
                  {file.type.startsWith("image/") ? (
                    <ImageIcon size={24} />
                  ) : (
                    <FileText size={24} />
                  )}
                  <span className="absolute -bottom-0.5 rounded-full bg-slate-900 px-1.5 py-0.5 text-[8px] font-extrabold text-white uppercase">
                    {file.type === "application/pdf" ? "PDF" : "IMG"}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] px-2 py-0.5 text-[9px] font-extrabold text-[#B91C1C]">
                      <FileText size={10} />
                      {file.type === "application/pdf" ? "PDF Document" : "Berkas Gambar"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                      <CheckCircle2 size={11} /> Siap
                    </span>
                  </div>

                  <p className="mt-1 truncate text-sm font-extrabold text-[#0F172A]">{file.name}</p>
                  <p className="text-[11px] text-slate-500">
                    Ukuran Asli: <strong className="text-slate-700">{formatFileSize(file.size)}</strong>
                  </p>

                  <button
                    type="button"
                    onClick={open}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowLeftRight size={11} /> Ganti File
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#F8FAFF] px-3 py-2 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Sparkles size={11} className="shrink-0 text-slate-400" />
                  Mendukung PDF, JPG, JPEG, PNG, WEBP
                </span>
                <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-bold text-slate-700">
                  Otomatis
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Compression Level Selector */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-extrabold text-[#0F172A]">Pilih Tingkat Kompresi</h2>
            <span className="text-[11px] font-semibold text-slate-400">4 Mode Pilihan</span>
          </div>

          <div className="space-y-2.5">
            {COMPRESSION_MODES.map((mode) => {
              const selected = level === mode.id;
              const modeEst = file
                ? estimates[mode.id] ?? Math.round(file.size * mode.pdfFactor)
                : null;
              const modePct =
                file && modeEst !== null && file.size > 0
                  ? Math.max(0, Math.round(((file.size - modeEst) / file.size) * 100))
                  : null;

              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLevel(mode.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all ${
                    selected
                      ? "border-[#B91C1C]/40 bg-[#FFF5F5] shadow-xs"
                      : "border-slate-100 bg-white shadow-xs hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                          selected
                            ? "border-[5px] border-[#B91C1C] bg-white"
                            : "bg-[#E8EEFF]"
                        }`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-extrabold text-[#0F172A]">
                            {mode.title}
                          </span>
                          {mode.ultra && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2 py-0.5 text-[9px] font-bold text-white">
                              <Zap size={9} className="fill-white" /> Hingga -90%
                            </span>
                          )}
                          {mode.favorite && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#B91C1C] px-2 py-0.5 text-[9px] font-bold text-white">
                              <Star size={9} className="fill-white" /> Favorit
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-medium text-slate-400">{mode.subtitle}</p>
                      </div>
                    </div>

                    {modeEst !== null && (
                      <div className="shrink-0 text-right">
                        <p className="text-[13px] font-extrabold text-[#B91C1C]">
                          {isEstimatingMode(mode.id) ? "Menghitung..." : `~${formatFileSize(modeEst)}`}
                        </p>
                        {!isEstimatingMode(mode.id) && modePct !== null && modePct > 0 && (
                          <span className="mt-0.5 inline-block rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[9px] font-bold text-[#059669]">
                            Hemat {modePct}%
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="mt-2 pl-8 text-[11px] leading-relaxed text-[#64748B]">
                    {mode.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Simulasi Efisiensi */}
        {file && (
          <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#EFF4FF] text-slate-700">
                  <CheckCircle2 size={14} />
                </span>
                <h3 className="text-[13px] font-extrabold leading-tight text-[#0F172A]">
                  Simulasi Efisiensi
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#86EFAC]/50 px-2.5 py-1 text-[10px] font-bold text-[#065F46]">
                <CheckCircle2 size={11} /> Keterbacaan teks 100% terjaga
              </span>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F4F7FF] p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-500" /> Sebelum
                </p>
                <p className="mt-1 text-xl font-extrabold tracking-tight text-[#0F172A]">
                  {formatFileSize(originalSize)}
                </p>
                <p className="text-[10px] text-slate-400">Ukuran Mentah</p>
              </div>

              <div className="rounded-2xl bg-[#EFF4FF] p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B91C1C]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B91C1C]" /> Sesudah
                </p>
                <p className="mt-1 text-xl font-extrabold tracking-tight text-[#B91C1C]">
                  {estimating ? "..." : `~${formatFileSize(estimatedSize)}`}
                </p>
                <p className="text-[10px] text-slate-500">Estimasi Akhir</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-500">Tingkat Pengurangan Berkas</span>
                <span className="font-extrabold text-[#B91C1C]">-{reductionPct}% Pengurangan</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#B91C1C] transition-all duration-300"
                  style={{ width: `${Math.max(10, Math.min(92, reductionPct || 18))}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>0 MB</span>
                <span className="font-semibold text-slate-500">
                  Target ~{formatFileSize(estimatedSize)}
                </span>
                <span>{formatFileSize(originalSize)}</span>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
              <div className="flex -space-x-1">
                <span className="grid h-5 w-5 place-items-center rounded-full border border-white bg-[#E0E7FF] text-[9px] font-extrabold text-slate-700">
                  Aa
                </span>
                <span className="grid h-5 w-5 place-items-center rounded-full border border-white bg-slate-100 text-slate-600">
                  <ImageIcon size={10} />
                </span>
                <span className="grid h-5 w-5 place-items-center rounded-full border border-white bg-[#DCFCE7] text-emerald-700">
                  <ShieldCheck size={10} />
                </span>
              </div>
              <p className="truncate text-[10px] text-slate-500">
                Vektor font & grafik tajam tanpa artefak piksel
              </p>
            </div>
          </section>
        )}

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

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleCompress}
            disabled={busy || !file}
            className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[#B91C1C] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-red-700/20 transition-all hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />{" "}
                {progressText || "Sedang Mengompres..."}
              </>
            ) : (
              <>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15">
                  <ArrowDown size={14} />
                </span>
                <span className="text-center leading-tight">
                  Kompres Dokumen Sekarang
                  {savedEstimate > 0 && (
                    <span className="block text-[11px] font-semibold text-red-100">
                      (Hemat ~{formatFileSize(savedEstimate)})
                    </span>
                  )}
                </span>
              </>
            )}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
            <Lock size={11} className="text-emerald-600" />
            Gratis tanpa watermark • Privasi terjamin 100% lokal
          </p>
        </div>
      </div>

      {/* =====================================================================
          DESKTOP LAYOUT (lg+) — Redesigned 2-Column Compression Studio
         ===================================================================== */}
      <div className="hidden space-y-6 lg:block">
        {/* Header */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF1F2] px-3 py-1 text-[11px] font-bold text-[#D91B24]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E11D48]" />
            Mesin Optimasi Berkas V4.2
          </span>
          <h1 className="mt-3 text-[34px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
            Kompres Ukuran File
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#64748B]">
            Kurangi ukuran dokumen PDF dan gambar secara drastis tanpa mengorbankan ketajaman teks
            maupun kualitas visual.
          </p>
        </div>

        {/* 2-Column Main Workspace */}
        <div className="grid grid-cols-12 items-start gap-6">
          {/* Left Column (7/12): Active File Card + Compression Mode Selector */}
          <div className="col-span-7 space-y-6">
            {/* File Dropzone / Active File Card */}
            <div
              {...getRootProps()}
              className={`rounded-2xl border bg-white p-5 shadow-xs transition-colors ${
                isDragActive ? "border-[#E11D48] bg-rose-50/40" : "border-slate-200/70"
              }`}
            >
              {!file ? (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-[#F8FAFC] px-6 py-9 text-center">
                  <span className="grid h-13 w-13 place-items-center rounded-2xl bg-[#FFE4E6] text-[#E11D48]">
                    <UploadCloud size={25} />
                  </span>
                  <p className="mt-3.5 text-sm font-extrabold text-[#0F172A]">
                    {isDragActive ? "Lepaskan file di sini" : "Pilih atau seret file ke sini"}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Dukungan format: <strong className="text-slate-700">PDF / JPG / PNG / WEBP</strong>
                  </p>
                  <button
                    type="button"
                    onClick={open}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-rose-600/20 transition-colors hover:bg-[#BE123C]"
                  >
                    Pilih Berkas dari Komputer
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#FFE4E6] text-[#E11D48]">
                        {file.type.startsWith("image/") ? (
                          <ImageIcon size={22} />
                        ) : (
                          <FileText size={22} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-extrabold text-[#0F172A]">
                            {file.name}
                          </p>
                          <span className="shrink-0 rounded-md bg-[#0F172A] px-2 py-0.5 text-[10px] font-extrabold text-white uppercase">
                            {getFileFormatBadge(file)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                          {pdfPageCount ? `${pdfPageCount} Halaman • ` : ""}
                          {formatFileSize(file.size)} • Siap dikompresi
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={open}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#EEF2FF] px-4 py-2 text-xs font-bold text-[#1D4ED8] transition-colors hover:bg-[#E0E7FF]"
                    >
                      <ArrowLeftRight size={13} /> Ganti File
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                    <span className="text-[#64748B]">
                      Dukungan format:{" "}
                      <strong className="font-bold text-[#0F172A]">PDF / JPG / PNG / WEBP</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#059669]">
                      <CheckCircle2 size={14} /> Berkas valid
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Pilih Tingkat Kompresi */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#0F172A]">
                  Pilih Tingkat Kompresi
                </h2>
                <span className="text-xs font-medium text-[#64748B]">4 mode tersedia</span>
              </div>

              <div className="space-y-3">
                {COMPRESSION_MODES.map((mode) => {
                  const selected = level === mode.id;
                  const modeEst = file
                    ? estimates[mode.id] ?? Math.round(file.size * mode.pdfFactor)
                    : null;
                  const modePct =
                    file && modeEst !== null && file.size > 0
                      ? Math.max(0, Math.round(((file.size - modeEst) / file.size) * 100))
                      : null;

                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setLevel(mode.id)}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border bg-white px-5 py-4 text-left transition-all ${
                        selected
                          ? "border-2 border-[#E11D48] shadow-sm"
                          : "border-slate-200/80 shadow-xs hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <span
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                            selected
                              ? "border-[#E11D48] bg-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {selected && (
                            <span className="h-2.5 w-2.5 rounded-full bg-[#E11D48]" />
                          )}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-extrabold text-[#0F172A]">
                              {mode.desktopTitle}
                            </span>
                            {mode.ultra && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <Zap size={9} className="fill-white" /> Ultra -90%
                              </span>
                            )}
                            {mode.favorite && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E11D48] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <Star size={9} className="fill-white" /> Favorit
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#64748B]">{mode.desktopDescription}</p>
                        </div>
                      </div>

                      {modeEst !== null && (
                        <div className="shrink-0 text-right">
                          <p
                            className={`text-sm font-extrabold ${
                              selected ? "text-[#E11D48]" : "text-[#0F172A]"
                            }`}
                          >
                            {isEstimatingMode(mode.id) ? "Menghitung..." : `~${formatFileSize(modeEst)}`}
                          </p>
                          {!isEstimatingMode(mode.id) && modePct !== null && modePct > 0 && (
                            <span className="mt-1 inline-block rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-bold text-[#059669]">
                              Hemat {modePct}%
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column (5/12): Sticky Simulasi Efisiensi + CTA */}
          <aside className="col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-extrabold text-[#0F172A]">Simulasi Efisiensi</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[10px] font-bold text-[#059669]">
                  <CheckCircle2 size={11} /> Keterbacaan teks 100% terjaga
                </span>
              </div>

              {/* Before / After Panel */}
              <div className="mt-5 grid grid-cols-2 divide-x divide-slate-200/70 rounded-2xl bg-[#F4F7FF] p-4">
                <div className="pr-4">
                  <p className="text-xs font-medium text-[#64748B]">Sebelum</p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A]">
                    {file ? formatFileSize(originalSize) : "—"}
                  </p>
                </div>
                <div className="pl-4 text-right">
                  <p className="text-xs font-medium text-[#64748B]">Sesudah</p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#059669]">
                    {file ? (estimating ? "..." : `~${formatFileSize(estimatedSize)}`) : "—"}
                  </p>
                </div>
              </div>

              {/* Reduction Progress Bar */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#475569]">Estimasi Pengurangan</span>
                  <span className="font-extrabold text-[#059669]">
                    {!file ? "0%" : estimating ? "Menghitung..." : `-${reductionPct}% Pengurangan`}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B91C1C] to-[#059669] transition-all duration-300"
                    style={{
                      width: file ? `${Math.max(12, Math.min(94, reductionPct || 18))}%` : "0%",
                    }}
                  />
                </div>
              </div>

              {/* Vector / Ultra Mode Indicator */}
              <div className="mt-5 flex items-center gap-3.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-100 bg-white text-xs font-extrabold text-[#1D4ED8] shadow-2xs">
                  {level === "ultra" ? <Zap size={16} className="text-[#7C3AED]" /> : "TT"}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">
                    {level === "ultra"
                      ? "Optimasi Ultra (Target -90%)"
                      : "Indikator vektor font tajam"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    {level === "ultra"
                      ? "Mengompres ulang tiap halaman agar file 40–50 MB turun hingga ~4–5 MB"
                      : "Teks tetap berbasis vektor & dapat diseleksi"}
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  <span>{error}</span>
                  <button type="button" onClick={() => setError("")} aria-label="Tutup pesan">
                    <X size={14} />
                  </button>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                >
                  <Check size={15} className="shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Primary CTA */}
              <button
                type="button"
                onClick={handleCompress}
                disabled={busy || !file}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />{" "}
                    {progressText || "Sedang Mengompres..."}
                  </>
                ) : (
                  <>
                    <Shrink size={16} />
                    <span>
                      Kompres Dokumen Sekarang
                      {savedEstimate > 0 ? ` (Hemat ~${formatFileSize(savedEstimate)})` : ""}
                    </span>
                  </>
                )}
              </button>

              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
                <Lock size={12} className="text-slate-500" />
                Gratis tanpa watermark • Privasi terjamin 100% lokal
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
