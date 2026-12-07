import { PDFDocument } from "pdf-lib";

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function savePdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  saveBlob(blob, filename);
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Gambar gagal diproses."))),
      type,
      quality,
    );
  });
}

export async function compressImage(file: File, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Browser tidak dapat memproses gambar ini.");
    context.drawImage(bitmap, 0, 0);
    const outputQuality = file.type === "image/png" ? undefined : quality;
    const blob = await canvasToBlob(canvas, file.type, outputQuality);
    return { blob, width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}

/**
 * Ultra compression for large images (e.g., 40–50 MB -> 2–4 MB or smaller):
 * downscales oversized dimensions and encodes with aggressive JPEG/WebP quality.
 */
export async function compressImageUltra(file: File, maxDimension = 1280, quality = 0.32) {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Browser tidak dapat memproses gambar ini.");
    // White backdrop for PNG/transparent sources converted to JPEG
    const outputMime = file.type === "image/webp" ? "image/webp" : "image/jpeg";
    if (outputMime === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, outputMime, quality);
    const ext = outputMime === "image/webp" ? "webp" : "jpg";
    return { blob, width, height, ext };
  } finally {
    bitmap.close();
  }
}

function getUltraPdfSettings(numPages: number) {
  if (numPages > 120) return { maxDim: 760, jpegQuality: 0.28 };
  if (numPages > 60) return { maxDim: 840, jpegQuality: 0.32 };
  if (numPages > 20) return { maxDim: 920, jpegQuality: 0.35 };
  return { maxDim: 1000, jpegQuality: 0.38 };
}

async function renderUltraPageJpeg(
  srcDoc: import("pdfjs-dist").PDFDocumentProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  maxDim: number,
  jpegQuality: number,
) {
  const page = await srcDoc.getPage(pageNum);
  const baseVp = page.getViewport({ scale: 1 });
  const scale = Math.min(1.1, maxDim / Math.max(baseVp.width, baseVp.height));
  const renderVp = page.getViewport({ scale });

  canvas.width = Math.max(1, Math.floor(renderVp.width));
  canvas.height = Math.max(1, Math.floor(renderVp.height));

  ctx.filter = "none";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle contrast boost whitens noisy backgrounds -> sharper text + much smaller JPEG
  ctx.filter = "contrast(1.12) brightness(1.04)";
  await page.render({ canvasContext: ctx, viewport: renderVp }).promise;
  ctx.filter = "none";
  page.cleanup();

  const jpgBlob = await canvasToBlob(canvas, "image/jpeg", jpegQuality);
  return { jpgBlob, width: baseVp.width, height: baseVp.height };
}

/**
 * Estimates the real Ultra-compressed PDF size by sampling up to 5 evenly-spaced pages
 * with the exact same canvas/JPEG pipeline used in compressPdfUltra.
 */
export async function estimatePdfUltraSize(file: File): Promise<number> {
  const sourceBuffer = await file.arrayBuffer();
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

  const srcDoc = await pdfjs.getDocument({ data: new Uint8Array(sourceBuffer.slice(0)) }).promise;
  const numPages = srcDoc.numPages;
  const { maxDim, jpegQuality } = getUltraPdfSettings(numPages);

  const samplePages = Array.from(
    new Set([
      1,
      Math.max(1, Math.round(numPages * 0.25)),
      Math.max(1, Math.round(numPages * 0.5)),
      Math.max(1, Math.round(numPages * 0.75)),
      numPages,
    ]),
  );

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    await srcDoc.destroy();
    return Math.round(file.size * 0.25);
  }

  let sampledBytes = 0;
  try {
    for (const pageNum of samplePages) {
      const { jpgBlob } = await renderUltraPageJpeg(
        srcDoc,
        pageNum,
        canvas,
        ctx,
        maxDim,
        jpegQuality,
      );
      // Include small PDF page/xref overhead (~900 B/page with object streams)
      sampledBytes += jpgBlob.size + 900;
    }
  } finally {
    canvas.width = 1;
    canvas.height = 1;
    await srcDoc.destroy();
  }

  const avgPerPage = sampledBytes / samplePages.length;
  const estimated = Math.round(avgPerPage * numPages);
  return Math.min(file.size, Math.max(1024, estimated));
}

/**
 * Ultra compression for heavy/scanned PDFs (e.g., 40–50 MB -> ~2–5 MB):
 * rasterizes each page on a single reused canvas at adaptive readable DPI with
 * background-whitening contrast boost and compact JPEG encoding.
 */
export async function compressPdfUltra(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const sourceBuffer = await file.arrayBuffer();
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

  const srcDoc = await pdfjs.getDocument({ data: new Uint8Array(sourceBuffer.slice(0)) }).promise;
  const numPages = srcDoc.numPages;
  const { maxDim, jpegQuality } = getUltraPdfSettings(numPages);

  const outPdf = await PDFDocument.create();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    await srcDoc.destroy();
    throw new Error("Browser tidak dapat memproses kanvas PDF.");
  }

  try {
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const { jpgBlob, width, height } = await renderUltraPageJpeg(
        srcDoc,
        pageNum,
        canvas,
        ctx,
        maxDim,
        jpegQuality,
      );
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await outPdf.embedJpg(jpgBytes);

      const outPage = outPdf.addPage([width, height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width,
        height,
      });

      onProgress?.(pageNum, numPages);
      // Yield to event loop so UI stays responsive on large PDFs
      await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
    }
  } finally {
    canvas.width = 1;
    canvas.height = 1;
    await srcDoc.destroy();
  }

  const ultraBytes = await outPdf.save({ useObjectStreams: true });

  // Safety guard: if a tiny pure-text PDF somehow got bigger, fall back to lossless object-stream save
  if (ultraBytes.byteLength >= file.size) {
    const fallbackDoc = await PDFDocument.load(sourceBuffer, { ignoreEncryption: true });
    const fallbackBytes = await fallbackDoc.save({ useObjectStreams: true });
    return { bytes: fallbackBytes, pageCount: fallbackDoc.getPageCount() };
  }

  return { bytes: ultraBytes, pageCount: numPages };
}

export function parsePageRanges(input: string, pageCount: number): number[] {
  const pages = new Set<number>();
  for (const rawPart of input.split(",")) {
    const part = rawPart.trim();
    if (!part) continue;
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) throw new Error("Gunakan format halaman seperti 1, 3-5, 8.");
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Rentang halaman harus berada di antara 1 dan ${pageCount}.`);
    }
    for (let page = start; page <= end; page++) pages.add(page - 1);
  }
  if (!pages.size) throw new Error("Masukkan setidaknya satu halaman.");
  return [...pages].sort((a, b) => a - b);
}

export async function getPdfPageCount(file: File): Promise<number> {
  const buffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
  return doc.getPageCount();
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds an uncompressed (STORE) ZIP archive in memory without external dependencies.
 */
export function createZipBlob(entries: { name: string; data: Uint8Array }[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, entry.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((part) => part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength) as ArrayBuffer),
    ...centralParts.map((part) => part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength) as ArrayBuffer),
    eocd.buffer.slice(eocd.byteOffset, eocd.byteOffset + eocd.byteLength) as ArrayBuffer,
  ];

  return new Blob(blobParts, { type: "application/zip" });
}

export async function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  try {
    return { width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}

export interface ImageToPdfOptions {
  pageSize: "a4" | "letter" | "fit";
  orientation: "portrait" | "landscape";
  margin: "none" | "medium" | "wide";
  quality: "hq" | "standard" | "high-compression";
  cleanShadows: boolean;
}

const MM_TO_PT = 72 / 25.4;

function getMarginPt(margin: ImageToPdfOptions["margin"]): number {
  if (margin === "medium") return 15 * MM_TO_PT;
  if (margin === "wide") return 25 * MM_TO_PT;
  return 0;
}

async function prepareImageBytes(
  file: File,
  rotation: number,
  quality: ImageToPdfOptions["quality"],
  cleanShadows: boolean,
): Promise<{ bytes: Uint8Array; format: "jpg" | "png" }> {
  const isNativeJpg = file.type === "image/jpeg";
  const isNativePng = file.type === "image/png";

  if (rotation % 360 === 0 && !cleanShadows && quality === "hq" && (isNativeJpg || isNativePng)) {
    return {
      bytes: new Uint8Array(await file.arrayBuffer()),
      format: isNativePng ? "png" : "jpg",
    };
  }

  const bitmap = await createImageBitmap(file);
  try {
    const normalizedRot = ((rotation % 360) + 360) % 360;
    const swapAxes = normalizedRot === 90 || normalizedRot === 270;
    const rawW = swapAxes ? bitmap.height : bitmap.width;
    const rawH = swapAxes ? bitmap.width : bitmap.height;

    const maxDim =
      quality === "high-compression" ? 1600 : quality === "standard" ? 2400 : Math.max(rawW, rawH);
    const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
    const targetW = Math.max(1, Math.round(rawW * scale));
    const targetH = Math.max(1, Math.round(rawH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak dapat memproses gambar ini.");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);

    if (cleanShadows) {
      ctx.filter = "contrast(1.22) brightness(1.07)";
    }

    ctx.save();
    ctx.translate(targetW / 2, targetH / 2);
    ctx.rotate((normalizedRot * Math.PI) / 180);
    const drawW = swapAxes ? targetH : targetW;
    const drawH = swapAxes ? targetW : targetH;
    ctx.drawImage(bitmap, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const usePng = quality === "hq" && isNativePng && !cleanShadows;
    const mime = usePng ? "image/png" : "image/jpeg";
    const jpegQuality = quality === "hq" ? 0.94 : quality === "standard" ? 0.82 : 0.62;
    const blob = await canvasToBlob(canvas, mime, usePng ? undefined : jpegQuality);
    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      format: usePng ? "png" : "jpg",
    };
  } finally {
    bitmap.close();
  }
}

export async function addImagePageToPdf(
  pdfDoc: PDFDocument,
  item: { file: File; rotation: number },
  options: ImageToPdfOptions,
) {
  const { bytes, format } = await prepareImageBytes(
    item.file,
    item.rotation,
    options.quality,
    options.cleanShadows,
  );
  const embedded = format === "png" ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
  const marginPt = getMarginPt(options.margin);

  let pageW: number;
  let pageH: number;
  if (options.pageSize === "fit") {
    pageW = embedded.width + marginPt * 2;
    pageH = embedded.height + marginPt * 2;
  } else {
    const base = options.pageSize === "a4" ? [595.28, 841.89] : [612, 792];
    const isLandscape = options.orientation === "landscape";
    pageW = isLandscape ? base[1] : base[0];
    pageH = isLandscape ? base[0] : base[1];
  }

  const page = pdfDoc.addPage([pageW, pageH]);
  const availW = Math.max(10, pageW - marginPt * 2);
  const availH = Math.max(10, pageH - marginPt * 2);
  const scale = Math.min(availW / embedded.width, availH / embedded.height);
  const drawW = embedded.width * scale;
  const drawH = embedded.height * scale;

  page.drawImage(embedded, {
    x: (pageW - drawW) / 2,
    y: (pageH - drawH) / 2,
    width: drawW,
    height: drawH,
  });
}
