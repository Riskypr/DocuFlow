import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFStream,
  decodePDFRawStream,
  degrees,
} from "pdf-lib";

export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.type === "application/x-pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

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

export type PdfCompressLevel = "ultra" | "max" | "recommended" | "light";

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
export async function compressImageUltra(file: File, maxDimension = 1440, quality = 0.42) {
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
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, outputMime, quality);
    const ext = outputMime === "image/webp" ? "webp" : "jpg";
    return { blob, width, height, ext };
  } finally {
    bitmap.close();
  }
}

/**
 * Compresses any supported image (JPG, PNG, WebP) according to the chosen compression category.
 * Guarantees PNG files also shrink in max/recommended modes and never bloats beyond original size.
 */
export async function compressImageByLevel(
  file: File,
  level: PdfCompressLevel,
): Promise<{ blob: Blob; ext: string }> {
  if (level === "ultra") {
    const { blob, ext } = await compressImageUltra(file);
    return blob.size < file.size
      ? { blob, ext }
      : { blob: file, ext: IMAGE_TYPES[file.type] ?? "jpg" };
  }

  const settings: Record<
    Exclude<PdfCompressLevel, "ultra">,
    { maxDim: number; quality: number; pngScale: number }
  > = {
    max: { maxDim: 2000, quality: 0.55, pngScale: 0.65 },
    recommended: { maxDim: 2600, quality: 0.78, pngScale: 0.85 },
    light: { maxDim: 3840, quality: 0.92, pngScale: 1 },
  };
  const cfg = settings[level];

  const bitmap = await createImageBitmap(file);
  try {
    const isPng = file.type === "image/png";
    const baseScale = Math.min(1, cfg.maxDim / Math.max(bitmap.width, bitmap.height));
    const scale = isPng ? Math.min(baseScale, cfg.pngScale) : baseScale;
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak dapat memproses gambar ini.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);

    if (isPng) {
      // Check if PNG actually uses transparency before deciding output format
      const imgData = ctx.getImageData(0, 0, width, height).data;
      let hasAlpha = false;
      for (let i = 3; i < imgData.length; i += 16) {
        if (imgData[i] < 250) {
          hasAlpha = true;
          break;
        }
      }
      if (!hasAlpha && level !== "light") {
        const jpgBlob = await canvasToBlob(canvas, "image/jpeg", cfg.quality);
        if (jpgBlob.size < file.size) return { blob: jpgBlob, ext: "jpg" };
      }
      const pngBlob = await canvasToBlob(canvas, "image/png");
      if (pngBlob.size < file.size) return { blob: pngBlob, ext: "png" };
      return { blob: file, ext: "png" };
    }

    const blob = await canvasToBlob(canvas, file.type, cfg.quality);
    const ext = IMAGE_TYPES[file.type] ?? "jpg";
    return blob.size < file.size ? { blob, ext } : { blob: file, ext };
  } finally {
    bitmap.close();
  }
}

interface PdfCompressProfile {
  imageMaxDim: number;
  imageQuality: number;
  raster?: { maxDim: number; quality: number; contrast?: boolean };
}

const PDF_PROFILES: Record<PdfCompressLevel, PdfCompressProfile> = {
  ultra: {
    imageMaxDim: 1100,
    imageQuality: 0.4,
    raster: { maxDim: 1000, quality: 0.4, contrast: true },
  },
  max: {
    imageMaxDim: 1500,
    imageQuality: 0.54,
    raster: { maxDim: 1350, quality: 0.56 },
  },
  recommended: {
    imageMaxDim: 2100,
    imageQuality: 0.72,
    raster: { maxDim: 1700, quality: 0.72 },
  },
  light: {
    imageMaxDim: 3000,
    imageQuality: 0.86,
  },
};

const yieldToMain = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));

function imageComponents(cs: PDFObject | undefined): number | null {
  if (cs === PDFName.of("DeviceRGB")) return 3;
  if (cs === PDFName.of("DeviceGray")) return 1;
  if (cs instanceof PDFArray && cs.get(0) === PDFName.of("ICCBased")) {
    const profile = cs.lookup(1);
    if (profile instanceof PDFStream) {
      const n = profile.dict.lookupMaybe(PDFName.of("N"), PDFNumber)?.asNumber();
      if (n === 1 || n === 3) return n;
    }
  }
  return null;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function unfilterPngPredictor(
  encoded: Uint8Array,
  width: number,
  height: number,
  comps: number,
): Uint8Array | null {
  const rowBytes = width * comps;
  const stride = rowBytes + 1;
  if (encoded.length < height * stride) return null;

  const out = new Uint8Array(height * rowBytes);
  for (let y = 0; y < height; y++) {
    const inStart = y * stride;
    const outStart = y * rowBytes;
    const filterType = encoded[inStart];
    for (let x = 0; x < rowBytes; x++) {
      const raw = encoded[inStart + 1 + x];
      const left = x >= comps ? out[outStart + x - comps] : 0;
      const up = y > 0 ? out[outStart - rowBytes + x] : 0;
      const upLeft = y > 0 && x >= comps ? out[outStart - rowBytes + x - comps] : 0;

      let val = raw;
      if (filterType === 1) val = (raw + left) & 0xff;
      else if (filterType === 2) val = (raw + up) & 0xff;
      else if (filterType === 3) val = (raw + ((left + up) >> 1)) & 0xff;
      else if (filterType === 4) val = (raw + paethPredictor(left, up, upLeft)) & 0xff;
      else if (filterType !== 0) return null;
      out[outStart + x] = val;
    }
  }
  return out;
}

interface DecodablePdfImage {
  ref: PDFRef;
  stream: PDFRawStream;
  width: number;
  height: number;
  comps: number;
  kind: "jpeg" | "flate";
  predictor: number;
  hasSMask: boolean;
}

function inspectPdfImages(doc: PDFDocument) {
  const context = doc.context;
  const N = (name: string) => PDFName.of(name);

  const rawImages: [PDFRef, PDFRawStream][] = [];
  const softMaskTags = new Set<string>();
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (obj.dict.get(N("Subtype")) !== N("Image")) continue;
    rawImages.push([ref, obj]);
    const smask = obj.dict.get(N("SMask"));
    if (smask instanceof PDFRef) softMaskTags.add(smask.tag);
  }

  const decodable: DecodablePdfImage[] = [];
  let decodableBytes = 0;
  let skippedHeavyCount = 0;

  for (const [ref, stream] of rawImages) {
    if (softMaskTags.has(ref.tag)) continue;
    const dict = stream.dict;
    if (stream.contents.length < 8_000) continue;

    const width = dict.lookupMaybe(N("Width"), PDFNumber)?.asNumber() ?? 0;
    const height = dict.lookupMaybe(N("Height"), PDFNumber)?.asNumber() ?? 0;
    if (width * height < 20_000) continue;

    if (dict.has(N("ImageMask")) || dict.has(N("Mask")) || dict.has(N("Decode"))) {
      skippedHeavyCount += 1;
      continue;
    }

    const comps = imageComponents(dict.lookup(N("ColorSpace")));
    if (!comps) {
      skippedHeavyCount += 1;
      continue;
    }

    const filter = dict.lookup(N("Filter"));
    const filters =
      filter instanceof PDFName ? [filter] : filter instanceof PDFArray ? filter.asArray() : [];

    if (filters.length === 1 && filters[0] === N("DCTDecode")) {
      decodable.push({
        ref,
        stream,
        width,
        height,
        comps,
        kind: "jpeg",
        predictor: 1,
        hasSMask: dict.has(N("SMask")),
      });
      decodableBytes += stream.contents.length;
    } else if (
      filters.length === 1 &&
      filters[0] === N("FlateDecode") &&
      dict.lookupMaybe(N("BitsPerComponent"), PDFNumber)?.asNumber() === 8
    ) {
      const parms = dict.lookupMaybe(N("DecodeParms"), PDFDict);
      const predictor = parms?.lookupMaybe(N("Predictor"), PDFNumber)?.asNumber() ?? 1;
      if (predictor === 1 || (predictor >= 10 && predictor <= 15)) {
        decodable.push({
          ref,
          stream,
          width,
          height,
          comps,
          kind: "flate",
          predictor,
          hasSMask: dict.has(N("SMask")),
        });
        decodableBytes += stream.contents.length;
      } else {
        skippedHeavyCount += 1;
      }
    } else {
      skippedHeavyCount += 1;
    }
  }

  return { decodable, decodableBytes, skippedHeavyCount };
}

async function decodePdfImageBitmap(item: DecodablePdfImage): Promise<ImageBitmap | null> {
  try {
    if (item.kind === "jpeg") {
      return await createImageBitmap(
        new Blob([item.stream.contents as BlobPart], { type: "image/jpeg" }),
      );
    }
    const decoded = decodePDFRawStream(item.stream).decode();
    const raw =
      item.predictor >= 10
        ? unfilterPngPredictor(decoded, item.width, item.height, item.comps)
        : decoded;
    if (!raw || raw.length < item.width * item.height * item.comps) return null;

    const rgba = new Uint8ClampedArray(item.width * item.height * 4);
    for (let p = 0, s = 0; p < rgba.length; p += 4, s += item.comps) {
      const r = raw[s];
      rgba[p] = r;
      rgba[p + 1] = item.comps === 3 ? raw[s + 1] : r;
      rgba[p + 2] = item.comps === 3 ? raw[s + 2] : r;
      rgba[p + 3] = 255;
    }
    return await createImageBitmap(new ImageData(rgba, item.width, item.height));
  } catch {
    return null;
  }
}

async function encodeImageStreamJpeg(
  bitmap: ImageBitmap,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  maxDim: number,
  quality: number,
  preserveDimensions: boolean,
) {
  const scale = preserveDimensions
    ? 1
    : Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const tw = Math.max(1, Math.round(bitmap.width * scale));
  const th = Math.max(1, Math.round(bitmap.height * scale));
  canvas.width = tw;
  canvas.height = th;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, tw, th);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, tw, th);
  const jpg = await canvasToBlob(canvas, "image/jpeg", quality);
  return { jpg, tw, th };
}

/**
 * Stage 1 — vector-preserving: re-encodes embedded images (photos/scans) at the target
 * category's DPI and quality while keeping text, fonts and vector graphics 100% crisp.
 */
async function recompressPdfImages(
  buffer: ArrayBuffer,
  profile: PdfCompressProfile,
  onProgress?: (text: string) => void,
) {
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true, updateMetadata: false });
  const { decodable, skippedHeavyCount } = inspectPdfImages(doc);
  const context = doc.context;
  const N = (name: string) => PDFName.of(name);

  let replacedCount = 0;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak dapat memproses kanvas.");

  try {
    for (let i = 0; i < decodable.length; i++) {
      const item = decodable[i];
      onProgress?.(`Mengoptimasi gambar ${i + 1} / ${decodable.length}...`);
      if ((i + 1) % 3 === 0) await yieldToMain();

      const source = await decodePdfImageBitmap(item);
      if (!source) continue;

      try {
        const { jpg, tw, th } = await encodeImageStreamJpeg(
          source,
          canvas,
          ctx,
          profile.imageMaxDim,
          profile.imageQuality,
          item.hasSMask,
        );

        if (jpg.size >= item.stream.contents.length * 0.92) continue;

        const newStream = context.stream(new Uint8Array(await jpg.arrayBuffer()), {
          Type: "XObject",
          Subtype: "Image",
          Width: tw,
          Height: th,
          ColorSpace: "DeviceRGB",
          BitsPerComponent: 8,
          Filter: "DCTDecode",
        });
        const smask = item.stream.dict.get(N("SMask"));
        if (smask) newStream.dict.set(N("SMask"), smask);
        context.assign(item.ref, newStream);
        replacedCount += 1;
      } finally {
        source.close();
      }
    }
  } finally {
    canvas.width = 1;
    canvas.height = 1;
  }

  onProgress?.("Menyusun ulang dokumen...");
  await yieldToMain();
  const bytes = await doc.save({ useObjectStreams: true });
  return { bytes, pageCount: doc.getPageCount(), replacedCount, skippedHeavyCount };
}

function getRasterSettings(
  numPages: number,
  base: { maxDim: number; quality: number; contrast?: boolean },
) {
  if (!base.contrast) return base;
  if (numPages > 120) return { maxDim: 760, quality: 0.28, contrast: true };
  if (numPages > 60) return { maxDim: 840, quality: 0.32, contrast: true };
  if (numPages > 20) return { maxDim: 920, quality: 0.35, contrast: true };
  return base;
}

async function renderPdfPageToJpeg(
  srcDoc: import("pdfjs-dist").PDFDocumentProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  settings: { maxDim: number; quality: number; contrast?: boolean },
) {
  const page = await srcDoc.getPage(pageNum);
  const baseVp = page.getViewport({ scale: 1 });
  const scale = Math.min(2, settings.maxDim / Math.max(baseVp.width, baseVp.height));
  const vp = page.getViewport({ scale });

  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));

  ctx.filter = "none";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (settings.contrast) {
    ctx.filter = "contrast(1.12) brightness(1.04)";
  }
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  ctx.filter = "none";
  page.cleanup();

  const jpg = await canvasToBlob(canvas, "image/jpeg", settings.quality);
  return { jpg, width: baseVp.width, height: baseVp.height };
}

/**
 * Stage 2 — scan/vector-heavy fallback: rasterizes pages cleanly when Stage 1
 * could not compress the PDF meaningfully.
 */
async function rasterizePdf(
  buffer: ArrayBuffer,
  baseSettings: { maxDim: number; quality: number; contrast?: boolean },
  onProgress?: (text: string) => void,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  const srcDoc = await pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)) }).promise;
  const numPages = srcDoc.numPages;
  const settings = getRasterSettings(numPages, baseSettings);

  const outPdf = await PDFDocument.create();
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    await srcDoc.destroy();
    throw new Error("Browser tidak dapat memproses kanvas PDF.");
  }

  try {
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      const { jpg, width, height } = await renderPdfPageToJpeg(
        srcDoc,
        pageNum,
        canvas,
        ctx,
        settings,
      );
      const embedded = await outPdf.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      outPdf
        .addPage([width, height])
        .drawImage(embedded, { x: 0, y: 0, width, height });

      onProgress?.(`Mengompres halaman ${pageNum} / ${numPages}...`);
      await yieldToMain();
    }
  } finally {
    canvas.width = 1;
    canvas.height = 1;
    await srcDoc.destroy();
  }

  return { bytes: await outPdf.save({ useObjectStreams: true }), pageCount: numPages };
}

/**
 * Category-aware PDF compression for all 4 levels:
 * - `light`, `recommended`, `max`, `ultra` each use distinct image DPI/quality targets.
 * - Preserves vector text whenever possible, with clean raster fallback for scans/heavy PDFs.
 */
export async function compressPdfSmart(
  file: File,
  level: PdfCompressLevel,
  onProgress?: (text: string) => void,
): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const buffer = await file.arrayBuffer();
  const profile = PDF_PROFILES[level];

  let bestBytes: Uint8Array | null = null;
  let pageCount = 1;
  let skippedHeavyCount = 0;
  let replacedCount = 0;

  try {
    const stage1 = await recompressPdfImages(buffer, profile, onProgress);
    bestBytes = stage1.bytes;
    pageCount = stage1.pageCount;
    skippedHeavyCount = stage1.skippedHeavyCount;
    replacedCount = stage1.replacedCount;
  } catch {
    bestBytes = null;
  }

  const stage1Size = bestBytes?.byteLength ?? file.size;
  const shouldTryRaster =
    !!profile.raster &&
    (!bestBytes ||
      (level === "ultra" && stage1Size > file.size * 0.45) ||
      (level === "max" && stage1Size > file.size * 0.78 && file.size > 300_000) ||
      (level === "recommended" &&
        skippedHeavyCount > 0 &&
        replacedCount === 0 &&
        stage1Size > file.size * 0.88 &&
        file.size > 500_000));

  if (shouldTryRaster && profile.raster) {
    try {
      const stage2 = await rasterizePdf(buffer, profile.raster, onProgress);
      if (!bestBytes || stage2.bytes.byteLength < bestBytes.byteLength) {
        bestBytes = stage2.bytes;
        pageCount = stage2.pageCount;
      }
    } catch {
      // Keep Stage 1 result
    }
  }

  if (!bestBytes || bestBytes.byteLength >= file.size) {
    const doc = await PDFDocument.load(buffer, { ignoreEncryption: true });
    const lossless = await doc.save({ useObjectStreams: true });
    pageCount = doc.getPageCount();
    if (lossless.byteLength < file.size) {
      return { bytes: lossless, pageCount };
    }
    return { bytes: new Uint8Array(buffer), pageCount };
  }

  return { bytes: bestBytes, pageCount };
}

/**
 * Estimates realistic output sizes for ALL 4 PDF compression categories in one pass
 * by sampling embedded images (Stage 1) and, where applicable, sample PDF pages (Stage 2).
 */
export async function estimatePdfCompressionSizes(
  file: File,
): Promise<Partial<Record<PdfCompressLevel, number>>> {
  const buffer = await file.arrayBuffer();
  const doc = await PDFDocument.load(buffer, { ignoreEncryption: true, updateMetadata: false });
  const numPages = doc.getPageCount();
  const { decodable, decodableBytes, skippedHeavyCount } = inspectPdfImages(doc);

  const levels: PdfCompressLevel[] = ["ultra", "max", "recommended", "light"];
  const estimates: Partial<Record<PdfCompressLevel, number>> = {};

  // Estimate Stage 1 from up to 3 largest decodable images
  if (decodable.length > 0 && decodableBytes > 0) {
    const sampleImages = [...decodable]
      .sort((a, b) => b.stream.contents.length - a.stream.contents.length)
      .slice(0, 3);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const totals: Record<PdfCompressLevel, { orig: number; comp: number }> = {
        ultra: { orig: 0, comp: 0 },
        max: { orig: 0, comp: 0 },
        recommended: { orig: 0, comp: 0 },
        light: { orig: 0, comp: 0 },
      };

      try {
        for (const item of sampleImages) {
          const bmp = await decodePdfImageBitmap(item);
          if (!bmp) continue;
          try {
            for (const lvl of levels) {
              const p = PDF_PROFILES[lvl];
              const { jpg } = await encodeImageStreamJpeg(
                bmp,
                canvas,
                ctx,
                p.imageMaxDim,
                p.imageQuality,
                item.hasSMask,
              );
              const origLen = item.stream.contents.length;
              totals[lvl].orig += origLen;
              totals[lvl].comp += jpg.size < origLen * 0.92 ? jpg.size : origLen;
            }
          } finally {
            bmp.close();
          }
        }
      } finally {
        canvas.width = 1;
        canvas.height = 1;
      }

      const fixedBytes = Math.max(0, file.size - decodableBytes);
      for (const lvl of levels) {
        if (totals[lvl].orig > 0) {
          const ratio = totals[lvl].comp / totals[lvl].orig;
          const projected = Math.round(fixedBytes * 0.96 + decodableBytes * ratio);
          estimates[lvl] = Math.min(file.size, Math.max(1024, projected));
        }
      }
    }
  }

  // If Stage 2 rasterization would likely kick in (scans, unsupported filters, or Ultra still >45%),
  // sample up to 3 pages via PDF.js to refine Ultra / Max estimates.
  const ultraStage1 = estimates.ultra ?? file.size;
  if (skippedHeavyCount > 0 || ultraStage1 > file.size * 0.45) {
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
      const srcDoc = await pdfjs.getDocument({ data: new Uint8Array(buffer.slice(0)) }).promise;
      const samplePages = Array.from(
        new Set([1, Math.max(1, Math.ceil(numPages / 2)), numPages]),
      );

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        try {
          const ultraCfg = getRasterSettings(numPages, PDF_PROFILES.ultra.raster!);
          let ultraSampleBytes = 0;
          for (const pageNum of samplePages) {
            const { jpg } = await renderPdfPageToJpeg(srcDoc, pageNum, canvas, ctx, ultraCfg);
            ultraSampleBytes += jpg.size + 900;
          }
          const rasterUltra = Math.min(
            file.size,
            Math.max(1024, Math.round((ultraSampleBytes / samplePages.length) * numPages)),
          );
          if (!estimates.ultra || rasterUltra < estimates.ultra) {
            estimates.ultra = rasterUltra;
          }

          if (
            (!estimates.max || estimates.max > file.size * 0.78) &&
            file.size > 300_000
          ) {
            const maxCfg = PDF_PROFILES.max.raster!;
            let maxSampleBytes = 0;
            for (const pageNum of samplePages) {
              const { jpg } = await renderPdfPageToJpeg(srcDoc, pageNum, canvas, ctx, maxCfg);
              maxSampleBytes += jpg.size + 900;
            }
            const rasterMax = Math.min(
              file.size,
              Math.max(1024, Math.round((maxSampleBytes / samplePages.length) * numPages)),
            );
            if (!estimates.max || rasterMax < estimates.max) {
              estimates.max = rasterMax;
            }
          }
        } finally {
          canvas.width = 1;
          canvas.height = 1;
          await srcDoc.destroy();
        }
      } else {
        await srcDoc.destroy();
      }
    } catch {
      // Fallback to Stage 1 / heuristic estimates
    }
  }

  for (const lvl of levels) {
    if (estimates[lvl] === undefined) {
      const fallbackFactor =
        lvl === "ultra" ? 0.55 : lvl === "max" ? 0.85 : lvl === "recommended" ? 0.92 : 0.97;
      estimates[lvl] = Math.round(file.size * fallbackFactor);
    }
  }

  return estimates;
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

export type MergePageSizeMode = "a4" | "first" | "original";

function getVisualPageBox(page: import("pdf-lib").PDFPage) {
  const crop = page.getCropBox();
  const media = page.getMediaBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  const swap = rot === 90 || rot === 270;
  return {
    crop,
    media,
    rot,
    visW: swap ? crop.height : crop.width,
    visH: swap ? crop.width : crop.height,
  };
}

function isExactPageMatch(
  box: ReturnType<typeof getVisualPageBox>,
  targetW: number,
  targetH: number,
): boolean {
  return (
    Math.abs(box.visW - targetW) < 1 &&
    Math.abs(box.visH - targetH) < 1 &&
    box.rot === 0 &&
    Math.abs(box.crop.x) < 0.5 &&
    Math.abs(box.crop.y) < 0.5 &&
    Math.abs(box.media.x) < 0.5 &&
    Math.abs(box.media.y) < 0.5
  );
}

/**
 * Merges multiple PDF files into one PDFDocument.
 * When `pageSizeMode` is `"a4"` or `"first"`, every page is scaled proportionally
 * and centered onto the uniform paper size without cropping or stretching.
 */
export async function mergePdfDocuments(
  files: File[],
  pageSizeMode: MergePageSizeMode = "a4",
): Promise<PDFDocument> {
  const merged = await PDFDocument.create();
  let targetSize: [number, number] | null =
    pageSizeMode === "a4" ? [595.28, 841.89] : null;

  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer(), {
      ignoreEncryption: true,
    });
    const srcPages = source.getPages();
    if (srcPages.length === 0) continue;

    if (pageSizeMode === "original") {
      const copied = await merged.copyPages(source, source.getPageIndices());
      copied.forEach((page) => merged.addPage(page));
      continue;
    }

    if (!targetSize) {
      const firstBox = getVisualPageBox(srcPages[0]);
      targetSize = [firstBox.visW, firstBox.visH];
    }
    const [targetW, targetH] = targetSize;
    const boxes = srcPages.map(getVisualPageBox);

    // Identify pages needing scaling/normalization vs exact match or blank
    const toEmbedIndices: number[] = [];
    const toEmbedPages: import("pdf-lib").PDFPage[] = [];
    const toEmbedBoxes: { left: number; bottom: number; right: number; top: number }[] = [];

    srcPages.forEach((srcPage, idx) => {
      const box = boxes[idx];
      if (isExactPageMatch(box, targetW, targetH)) return;

      const contents = srcPage.node.normalizedEntries().Contents;
      if (contents && contents.size() > 0) {
        toEmbedIndices.push(idx);
        toEmbedPages.push(srcPage);
        toEmbedBoxes.push({
          left: box.crop.x,
          bottom: box.crop.y,
          right: box.crop.x + box.crop.width,
          top: box.crop.y + box.crop.height,
        });
      }
    });

    // Batch-embed pages per source file so shared fonts/images aren't duplicated
    const embeddedList =
      toEmbedPages.length > 0 ? await merged.embedPages(toEmbedPages, toEmbedBoxes) : [];
    const embeddedByIndex = new Map<number, import("pdf-lib").PDFEmbeddedPage>();
    toEmbedIndices.forEach((pageIdx, i) => {
      embeddedByIndex.set(pageIdx, embeddedList[i]);
    });

    for (let idx = 0; idx < srcPages.length; idx++) {
      const embedded = embeddedByIndex.get(idx);
      const box = boxes[idx];
      if (embedded) {
        const { crop, rot, visW, visH } = box;
        const s = Math.min(targetW / visW, targetH / visH);
        const offsetX = (targetW - visW * s) / 2;
        const offsetY = (targetH - visH * s) / 2;

        let x = offsetX;
        let y = offsetY;
        let drawAngle = 0;
        if (rot === 90) {
          x = offsetX;
          y = offsetY + crop.width * s;
          drawAngle = -90;
        } else if (rot === 180) {
          x = offsetX + crop.width * s;
          y = offsetY + crop.height * s;
          drawAngle = 180;
        } else if (rot === 270) {
          x = offsetX + crop.height * s;
          y = offsetY;
          drawAngle = 90;
        }

        const outPage = merged.addPage([targetW, targetH]);
        outPage.drawPage(embedded, {
          x,
          y,
          xScale: s,
          yScale: s,
          rotate: degrees(drawAngle),
        });
      } else if (isExactPageMatch(box, targetW, targetH)) {
        const [copied] = await merged.copyPages(source, [idx]);
        merged.addPage(copied);
      } else {
        merged.addPage([targetW, targetH]);
      }
    }
  }

  return merged;
}
