"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
  DraggableProvided,
} from "@hello-pangea/dnd";
import { PDFDocument } from "pdf-lib";
import {
  ArrowDownUp,
  ArrowRight,
  Camera,
  Check,
  FileStack,
  GripVertical,
  ImagePlus,
  LoaderCircle,
  Lock,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  addImagePageToPdf,
  createZipBlob,
  formatFileSize,
  getImageDimensions,
  type ImageToPdfOptions,
} from "@/lib/pdf-utils";
import type {
  ImagePdfQuality,
  ImageQueueItem,
  PdfMargin,
  PdfOrientation,
  PdfPageSize,
  ProcessedResult,
} from "./types";

interface ImageToPdfViewProps {
  initialFiles?: File[];
  persistedItems: ImageQueueItem[];
  onItemsChange: (items: ImageQueueItem[]) => void;
  onPreview: (result: ProcessedResult) => void;
}

const MAX_FILES = 30;
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB

const QUALITY_MULTIPLIER: Record<ImagePdfQuality, number> = {
  hq: 0.96,
  standard: 0.58,
  "high-compression": 0.34,
};

function getShortFormat(file: File): string {
  if (file.type === "image/png") return "PNG";
  if (file.type === "image/webp") return "WEBP";
  return "JPG";
}

function getFormatBadge(item: ImageQueueItem): string {
  const maxDim = Math.max(item.width, item.height);
  if (maxDim >= 3200) return "4K Foto";
  if (item.file.type === "image/png") return maxDim >= 1200 ? "PNG HD" : "PNG";
  if (item.file.type === "image/webp") return "WEBP";
  return maxDim >= 1600 ? "300 DPI" : "JPG";
}

function getOrientationLabel(item: ImageQueueItem): string {
  const swap = item.rotation % 180 !== 0;
  const w = swap ? item.height : item.width;
  const h = swap ? item.width : item.height;
  if (Math.abs(w - h) <= 20) return "Persegi";
  return w > h ? "Lanskap" : "Potret";
}

function renderImageCard(
  item: ImageQueueItem,
  index: number,
  provided: DraggableProvided,
  isDragging: boolean,
  onRotate: () => void,
  onRemove: () => void,
) {
  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      {...provided.dragHandleProps}
      style={provided.draggableProps.style}
      className={`flex cursor-grab items-center gap-2.5 rounded-2xl border bg-white p-2.5 select-none active:cursor-grabbing lg:gap-3 lg:rounded-xl lg:px-3.5 lg:py-3 ${
        isDragging
          ? "border-[#E11D48] shadow-xl ring-2 ring-[#E11D48]/20 opacity-95"
          : "border-slate-200/80 shadow-xs lg:shadow-none"
      }`}
    >
      <span aria-hidden="true" className="grid h-8 w-5 shrink-0 place-items-center text-slate-400">
        <GripVertical size={15} />
      </span>

      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-50 lg:h-11 lg:w-11">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.previewUrl}
          alt={item.file.name}
          draggable={false}
          style={{ transform: `rotate(${item.rotation}deg)` }}
          className="pointer-events-none h-full w-full object-cover"
        />
        <span className="absolute top-0.5 left-0.5 grid h-4 w-4 place-items-center rounded-full bg-[#0F172A]/85 text-[9px] font-bold text-white">
          {index + 1}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-[#0F172A] lg:text-[13px]">{item.file.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium text-[#64748B] lg:text-[11px]">
          <span className="hidden rounded bg-[#0F172A] px-1.5 py-0.5 text-[9px] font-extrabold text-white lg:inline-block">
            {getShortFormat(item.file)}
          </span>
          <span>{formatFileSize(item.file.size)}</span>
          <span>•</span>
          <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 lg:bg-transparent lg:p-0 lg:text-[11px] lg:font-medium lg:text-[#64748B]">
            {getFormatBadge(item)}
          </span>
          <span className="lg:hidden">•</span>
          <span className="lg:hidden">{getOrientationLabel(item)}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onRotate}
          title="Putar 90°"
          aria-label={`Putar ${item.file.name}`}
          className="grid h-8 w-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <RotateCw size={14} />
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onRemove}
          title="Hapus gambar"
          aria-label={`Hapus ${item.file.name}`}
          className="grid h-8 w-8 place-items-center rounded-full text-red-500 transition-colors hover:bg-red-50 hover:text-red-700 lg:text-slate-500 lg:hover:text-red-600"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

export default function ImageToPdfView({
  initialFiles,
  persistedItems,
  onItemsChange,
  onPreview,
}: ImageToPdfViewProps) {
  const [items, setItemsLocal] = useState<ImageQueueItem[]>(persistedItems);
  const [pageSize, setPageSize] = useState<PdfPageSize>("a4");
  const [orientation, setOrientation] = useState<PdfOrientation>("portrait");
  const [margin, setMargin] = useState<PdfMargin>("medium");
  const [quality, setQuality] = useState<ImagePdfQuality>("standard");
  const [cleanShadows, setCleanShadows] = useState(true);
  const [mergeIntoOne, setMergeIntoOne] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<Set<string>>(new Set());

  // Sync items to parent so they survive unmount
  const setItems = useCallback(
    (updater: ImageQueueItem[] | ((prev: ImageQueueItem[]) => ImageQueueItem[])) => {
      setItemsLocal((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        onItemsChange(next);
        return next;
      });
    },
    [onItemsChange],
  );

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const buildImageItems = useCallback(async (files: File[]): Promise<ImageQueueItem[]> => {
    const valid = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_FILE_BYTES);
    return Promise.all(
      valid.map(async (file, idx) => {
        const previewUrl = URL.createObjectURL(file);
        urlsRef.current.add(previewUrl);
        let width = 1200;
        let height = 1600;
        try {
          const dims = await getImageDimensions(file);
          width = dims.width;
          height = dims.height;
        } catch {
          // fallback dimensions if bitmap decoding fails
        }
        return {
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          previewUrl,
          width,
          height,
          rotation: 0,
        };
      }),
    );
  }, []);

  const addImages = async (incoming: File[]) => {
    const oversized = incoming.filter((f) => f.size > MAX_FILE_BYTES);
    const images = incoming.filter((f) => f.type.startsWith("image/") && f.size <= MAX_FILE_BYTES);

    if (!images.length) {
      setError(
        oversized.length
          ? "Ukuran berkas melebihi batas 25MB per gambar."
          : "Pilih file gambar berformat JPG, JPEG, PNG, atau WEBP.",
      );
      return;
    }

    setError(
      oversized.length ? `${oversized.length} berkas dilewati karena melebihi 25MB.` : "",
    );
    const entries = await buildImageItems(images);
    setItems((prev) => [...prev, ...entries].slice(0, MAX_FILES));
  };

  useEffect(() => {
    if (!initialFiles || initialFiles.length === 0) return;
    let active = true;
    void buildImageItems(initialFiles).then((entries) => {
      if (active && entries.length > 0) {
        setItems(entries.slice(0, MAX_FILES));
      }
    });
    return () => {
      active = false;
    };
  }, [initialFiles, buildImageItems, setItems]);

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (accepted) => void addImages(accepted),
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
    maxFiles: MAX_FILES,
    noClick: true,
  });

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const next = [...items];
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    setItems(next);
  };

  const rotateItem = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, rotation: (item.rotation + 90) % 360 } : item,
      ),
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        urlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const sortAutomatically = () => {
    setItems((prev) =>
      [...prev].sort((a, b) =>
        a.file.name.localeCompare(b.file.name, "id", { numeric: true, sensitivity: "base" }),
      ),
    );
  };

  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const estimatedBytes = Math.round(totalBytes * QUALITY_MULTIPLIER[quality]);
  const estimatedDeltaPct =
    totalBytes > 0 ? Math.round(((estimatedBytes - totalBytes) / totalBytes) * 100) : 0;
  const savingsBarPct =
    totalBytes > 0 ? Math.max(15, Math.min(92, Math.abs(estimatedDeltaPct) || 20)) : 0;

  const handleConvert = async () => {
    if (items.length === 0) {
      setError("Tambahkan minimal 1 gambar untuk dikonversi ke PDF.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const options: ImageToPdfOptions = {
        pageSize,
        orientation,
        margin,
        quality,
        cleanShadows,
      };

      if (mergeIntoOne || items.length === 1) {
        const pdfDoc = await PDFDocument.create();
        for (const item of items) {
          await addImagePageToPdf(pdfDoc, item, options);
        }
        const bytes = await pdfDoc.save();
        const pdfBuffer = bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength,
        ) as ArrayBuffer;
        const blob = new Blob([pdfBuffer], { type: "application/pdf" });
        const baseName =
          items.length === 1
            ? `${items[0].file.name.replace(/\.[^.]+$/, "")}.pdf`
            : "docuflow-gambar-ke-pdf.pdf";

        onPreview({
          id: crypto.randomUUID(),
          fileName: baseName,
          badgeLabel: "Hasil Gambar ke PDF",
          actionLabel: "Dikonversi",
          blob,
          pdfBuffer,
          pageCount: pdfDoc.getPageCount(),
          originalSize: totalBytes,
          sourceView: "image-to-pdf",
        });
      } else {
        const entries: { name: string; data: Uint8Array }[] = [];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const pdfDoc = await PDFDocument.create();
          await addImagePageToPdf(pdfDoc, item, options);
          const bytes = await pdfDoc.save();
          const cleanName = item.file.name.replace(/\.[^.]+$/, "");
          entries.push({ name: `${i + 1}-${cleanName}.pdf`, data: bytes });
        }
        const zipBlob = createZipBlob(entries);
        onPreview({
          id: crypto.randomUUID(),
          fileName: "docuflow-gambar-pdf.zip",
          badgeLabel: `${entries.length} PDF Terpisah (ZIP)`,
          actionLabel: "Dikonversi",
          blob: zipBlob,
          pageCount: entries.length,
          originalSize: totalBytes,
          zipEntries: entries.map((e) => ({ name: e.name, size: e.data.length })),
          sourceView: "image-to-pdf",
        });
      }
    } catch {
      setError("Gagal mengonversi salah satu gambar. Pastikan berkas tidak rusak.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1F2] px-3 py-1 text-[10px] font-bold tracking-wider text-[#D91B24] uppercase lg:text-[11px]">
            <ImagePlus size={11} className="lg:hidden" />
            <span className="hidden h-1.5 w-1.5 rounded-full bg-[#E11D48] lg:inline-block" />
            ALAT BARU • CONVERTER
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] lg:mt-3 lg:text-[34px] lg:leading-tight">
            Ubah Gambar ke PDF
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm lg:mt-2 lg:max-w-xl">
            <span className="lg:hidden">
              Satukan foto atau gambar (JPG, PNG, WEBP) menjadi dokumen PDF tajam dan rapi secara
              instan.
            </span>
            <span className="hidden lg:inline">
              Gabungkan dan konversi berkas gambar{" "}
              <strong className="font-bold text-[#0F172A]">JPG, PNG, WEBP</strong> menjadi dokumen
              PDF siap cetak secara instan dan aman di perangkat Anda.
            </span>
          </p>
        </div>

        {/* Desktop Local Privacy Badge */}
        <div className="hidden shrink-0 items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-2xs lg:inline-flex">
          <Lock size={13} className="text-[#059669]" />
          <span>100% Diproses Lokal • Tanpa Unggah Server</span>
        </div>
      </div>

      {/* Main Responsive Layout: stacked on mobile, 7/5 two-column on desktop */}
      <div className="space-y-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
        {/* Left Column (7/12 on desktop): Dropzone + Queue List */}
        <div className="space-y-5 lg:col-span-7">
          {/* Dropzone Card */}
          <div
            {...getRootProps()}
            className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-6 text-center transition-colors lg:rounded-2xl lg:px-8 lg:py-10 ${
              isDragActive
                ? "border-[#E11D48] bg-rose-50/50"
                : "border-slate-200 bg-white hover:border-slate-300 lg:border-[#FECDD3] lg:hover:border-[#FDA4AF]"
            }`}
          >
            <input {...getInputProps()} />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length > 0) void addImages(files);
                e.target.value = "";
              }}
            />

            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#FFE4E6] text-[#D91B24] lg:rounded-xl lg:bg-[#FFF1F2] lg:text-[#E11D48]">
              <ImagePlus size={22} />
            </span>
            <p className="mt-3 text-sm font-bold text-[#0F172A] lg:mt-4 lg:text-base lg:font-extrabold">
              {isDragActive ? "Lepaskan gambar di sini" : "Pilih atau Tarik Berkas Gambar"}
            </p>
            <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[#64748B] lg:max-w-md lg:text-xs">
              Mendukung format JPG, PNG, JPEG, WEBP resolusi penuh hingga 25 MB per berkas.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 lg:mt-5">
              <button
                type="button"
                onClick={open}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#D91B24] px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-red-600/20 transition-colors hover:bg-[#B8141C] lg:rounded-xl lg:bg-[#E11D48] lg:px-5 lg:hover:bg-[#BE123C]"
              >
                <Plus size={14} /> Tambah Gambar
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 lg:rounded-xl lg:border-transparent lg:bg-[#EEF2FF] lg:px-5 lg:text-[#1D4ED8] lg:hover:bg-[#E0E7FF]"
              >
                <Camera size={14} /> Foto Dokumen
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")} aria-label="Tutup pesan">
                <X size={14} />
              </button>
            </div>
          )}

          {/* Queue List: Urutan Lembar */}
          {items.length > 0 && (
            <section className="space-y-2.5 lg:rounded-2xl lg:border lg:border-slate-200/70 lg:bg-white lg:p-5 lg:shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A] lg:font-extrabold">
                    Urutan Lembar{" "}
                    <span className="hidden lg:inline">({items.length} Berkas)</span>
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 lg:hidden">
                    {items.length} Berkas
                  </span>
                  <span className="hidden rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-600 uppercase lg:inline-block">
                    Siap Konversi
                  </span>
                </div>
                <button
                  type="button"
                  onClick={sortAutomatically}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#D91B24] hover:text-[#B8141C] lg:text-[#1D4ED8] lg:hover:text-[#1E40AF]"
                >
                  <ArrowDownUp size={12} /> Atur Otomatis
                </button>
              </div>

              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable
                  droppableId="docuflow-image-to-pdf-list"
                  renderClone={(provided, snapshot, rubric) => {
                    const item = items[rubric.source.index];
                    return renderImageCard(
                      item,
                      rubric.source.index,
                      provided,
                      snapshot.isDragging,
                      () => rotateItem(item.id),
                      () => removeItem(item.id),
                    );
                  }}
                >
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className="space-y-2 lg:mt-3 lg:space-y-2.5"
                    >
                      {items.map((item, index) => (
                        <Draggable key={item.id} draggableId={item.id} index={index}>
                          {(drag, snapshot) =>
                            renderImageCard(
                              item,
                              index,
                              drag,
                              snapshot.isDragging,
                              () => rotateItem(item.id),
                              () => removeItem(item.id),
                            )
                          }
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </DragDropContext>
            </section>
          )}
        </div>

        {/* Right Column (5/12 on desktop): Sticky Layout Options + Summary + CTA */}
        <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-24">
          {/* Layout & Output Options Card */}
          <section className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 lg:rounded-2xl lg:border-slate-200/70">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={15} className="text-[#E11D48]" />
                <h2 className="text-sm font-bold text-[#0F172A] lg:text-[15px] lg:font-extrabold">
                  Tata Letak &amp; Opsi Output
                </h2>
              </div>
              <span className="text-[10px] font-semibold text-[#64748B] lg:hidden">Standar ISO</span>
            </div>

            {/* Ukuran Halaman */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-[#64748B]">Ukuran Halaman</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 lg:rounded-xl lg:bg-[#F4F7FF]">
                {(
                  [
                    { id: "a4", mobileLabel: "A4 (210×297)", desktopLabel: "A4" },
                    { id: "letter", mobileLabel: "Letter AS", desktopLabel: "Letter AS" },
                    { id: "fit", mobileLabel: "Sesuai Gambar", desktopLabel: "Sesuai Gambar" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPageSize(opt.id)}
                    className={`rounded-xl px-2 py-2 text-[11px] font-bold transition-all lg:rounded-lg ${
                      pageSize === opt.id
                        ? "bg-white text-[#0F172A] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="lg:hidden">{opt.mobileLabel}</span>
                    <span className="hidden lg:inline">{opt.desktopLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Orientasi & Margin Tepi — side by side on sm, stacked cleanly on lg */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-[#64748B]">Orientasi</p>
                <div
                  className={`grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 lg:gap-2.5 lg:bg-transparent lg:p-0 ${
                    pageSize === "fit" ? "opacity-50" : ""
                  }`}
                >
                  {(
                    [
                      { id: "portrait", label: "Potret", icon: RectangleVertical },
                      { id: "landscape", label: "Lanskap", icon: RectangleHorizontal },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = orientation === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={pageSize === "fit"}
                        onClick={() => setOrientation(opt.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all lg:border lg:py-2.5 lg:text-xs ${
                          active
                            ? "bg-white text-[#D91B24] shadow-xs lg:border-[#E11D48] lg:bg-[#FFF5F7] lg:text-[#E11D48] lg:shadow-none"
                            : "text-slate-500 hover:text-slate-800 lg:border-slate-200 lg:bg-white"
                        }`}
                      >
                        <Icon size={13} className="hidden lg:inline-block" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-[#64748B]">Margin Tepi</p>
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 lg:rounded-xl lg:bg-[#F4F7FF]">
                  {(
                    [
                      { id: "none", label: "Nol" },
                      { id: "medium", label: "15mm" },
                      { id: "wide", label: "Lebar" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMargin(opt.id)}
                      className={`rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all lg:rounded-lg lg:py-2 ${
                        margin === opt.id
                          ? "bg-white text-[#0F172A] shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Kualitas & Kompresi Berkas */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  <span className="lg:hidden">Kualitas &amp; Kompresi Berkas</span>
                  <span className="hidden lg:inline">Kualitas</span>
                </p>
                <span className="rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[9px] font-bold text-[#2563EB] lg:hidden">
                  Optimal Rekomendasi
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 lg:rounded-xl lg:bg-[#F4F7FF]">
                {(
                  [
                    { id: "hq", mobileLabel: "Kualitas Asli (HQ)", desktopLabel: "Asli HQ" },
                    {
                      id: "standard",
                      mobileLabel: "Standar (Web/Cetak)",
                      desktopLabel: "Standar Web-Cetak",
                    },
                    {
                      id: "high-compression",
                      mobileLabel: "Kompresi Tinggi",
                      desktopLabel: "Kompresi Tinggi",
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setQuality(opt.id)}
                    className={`rounded-xl px-2 py-2 text-[10px] leading-tight font-bold transition-all sm:text-[11px] lg:rounded-lg ${
                      quality === opt.id
                        ? "bg-white text-[#D91B24] shadow-xs lg:text-[#0F172A]"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span className="lg:hidden">{opt.mobileLabel}</span>
                    <span className="hidden lg:inline">{opt.desktopLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Toggle Rows */}
            <div className="space-y-2 lg:space-y-2.5 lg:border-t lg:border-slate-100 lg:pt-3">
              <button
                type="button"
                onClick={() => setCleanShadows((v) => !v)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-left transition-colors hover:bg-slate-50 lg:rounded-xl lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1.5"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#FFF1F2] text-[#D91B24] lg:hidden">
                    <Sparkles size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">Bersihkan Bayangan Foto</p>
                    <p className="text-[10px] text-[#64748B] lg:hidden">
                      Tingkatkan kontras teks &amp; latar kertas otomatis
                    </p>
                  </div>
                </div>
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${
                    cleanShadows
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-slate-300 bg-white text-transparent"
                  }`}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMergeIntoOne((v) => !v)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-left transition-colors hover:bg-slate-50 lg:rounded-xl lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1.5"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 lg:hidden">
                    <FileStack size={15} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">Gabung Menjadi 1 PDF</p>
                    <p className="text-[10px] text-[#64748B] lg:hidden">
                      Semua gambar tersusun dalam satu berkas terpadu
                    </p>
                  </div>
                </div>
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${
                    mergeIntoOne
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : "border-slate-300 bg-white text-transparent"
                  }`}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              </button>
            </div>
          </section>

          {/* Summary Card */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 lg:rounded-2xl lg:border-slate-200/70">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-slate-700 lg:hidden" />
                <h2 className="text-xs font-bold text-[#0F172A] lg:font-semibold lg:text-[#64748B]">
                  Ringkasan Konversi
                </h2>
              </div>
              <span className="text-[11px] font-bold text-[#64748B] lg:hidden">
                {items.length} Lembar Dokumen
              </span>
              <span className="hidden rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-extrabold text-[#059669] uppercase lg:inline-block">
                {items.length > 0 && estimatedDeltaPct < 0
                  ? `${estimatedDeltaPct}% Lebih Ringan`
                  : `${items.length} Lembar`}
              </span>
            </div>

            {/* Mobile stats */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] lg:hidden">
              <span>
                Total Ukuran Awal:{" "}
                <strong className="text-[#0F172A]">{formatFileSize(totalBytes)}</strong>
              </span>
              <span>
                Estimasi PDF:{" "}
                <strong className="text-emerald-600">
                  ~{formatFileSize(estimatedBytes)} (
                  {estimatedDeltaPct >= 0 ? `+${estimatedDeltaPct}` : estimatedDeltaPct}%)
                </strong>
              </span>
            </div>

            {/* Desktop compact summary + gradient bar */}
            <div className="mt-2.5 hidden lg:block">
              <p className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                <span>Total {formatFileSize(totalBytes)}</span>
                <ArrowRight size={14} className="text-slate-400" />
                <span className="text-[#059669]">Estimasi PDF ~{formatFileSize(estimatedBytes)}</span>
              </p>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E11D48] to-[#059669] transition-all duration-300"
                  style={{ width: `${savingsBarPct}%` }}
                />
              </div>
            </div>

            {/* Mobile CTA inside summary card */}
            <button
              type="button"
              disabled={busy || items.length === 0}
              onClick={() => void handleConvert()}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D91B24] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-red-600/20 transition-all hover:bg-[#B8141C] disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
            >
              {busy ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" /> Memproses Gambar ke PDF...
                </>
              ) : (
                <>
                  <Zap size={16} className="fill-white" /> Konversi ke PDF Sekarang
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[10px] text-[#64748B] lg:hidden">
              Diproses langsung di peramban • Privasi aman tanpa unggah ke server
            </p>
          </section>

          {/* Desktop Primary CTA Button */}
          <button
            type="button"
            disabled={busy || items.length === 0}
            onClick={() => void handleConvert()}
            className="hidden w-full items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
          >
            {busy ? (
              <>
                <LoaderCircle size={17} className="animate-spin" /> Memproses Gambar ke PDF...
              </>
            ) : (
              <>
                <Zap size={15} className="fill-white" /> Konversi ke PDF Sekarang
              </>
            )}
          </button>
        </aside>
      </div>
    </div>
  );
}
