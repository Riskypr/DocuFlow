export type ViewMode = "home" | "merge" | "compress" | "extract-rotate" | "image-to-pdf";

export type CompressionLevel = "ultra" | "max" | "recommended" | "light";

export type PdfPageSize = "a4" | "letter" | "fit";
export type PdfOrientation = "portrait" | "landscape";
export type PdfMargin = "none" | "medium" | "wide";
export type ImagePdfQuality = "hq" | "standard" | "high-compression";

export interface ImageQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  rotation: number; // 0, 90, 180, 270
}

export interface PdfQueueItem {
  id: string;
  file: File;
  pageCount: number | null;
}

export interface HistoryItem {
  id: string;
  name: string;
  sizeLabel: string;
  actionLabel: "Digabung" | "Dikompres" | "Diekstrak" | "Diputar" | "Dikonversi";
  timestampLabel: string;
  savedBytes?: number;
}

export interface ProcessedResult {
  id: string;
  fileName: string;
  badgeLabel: string;
  actionLabel: HistoryItem["actionLabel"];
  blob: Blob;
  pdfBuffer?: ArrayBuffer;
  pageCount?: number;
  originalSize?: number;
  zipEntries?: { name: string; size: number }[];
  sourceView: Exclude<ViewMode, "home">;
}
