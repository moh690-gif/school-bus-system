export interface CompressionResult {
  dataUrl: string;
  compressedBytes: number;
  originalBytes: number;
  format: "image/webp" | "image/jpeg";
}

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number;
  maxBytes?: number;
}

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
]);

const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024; // 12 MB safety ceiling

export function validateImageUpload(file: File): {
  valid: boolean;
  error?: string;
} {
  if (!file) {
    return { valid: false, error: "لم يتم اختيار ملف." };
  }
  const mime = (file.type || "").toLowerCase();
  const extMatch = /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name || "");
  if (!ALLOWED_IMAGE_TYPES.has(mime) && !extMatch) {
    return {
      valid: false,
      error: "صيغة الملف غير مدعومة. يرجى رفع صورة بصيغة JPG أو PNG أو WebP.",
    };
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    return {
      valid: false,
      error: "حجم الصورة الأصلي كبير جداً (الحد الأقصى 12 ميجابايت).",
    };
  }
  return { valid: true };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("تعذر قراءة الصورة المختارة."));
    };
    img.src = objectUrl;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

/**
 * Compresses an uploaded image in-browser using HTML5 Canvas to WebP/JPEG
 * with max dimension 1000px, default quality 0.7, and <= 200KB target size.
 */
export async function compressImageFile(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const check = validateImageUpload(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const maxDimension = options.maxDimension ?? 1000;
  const initialQuality = options.quality ?? 0.7;
  const maxBytes = options.maxBytes ?? 200 * 1024;

  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width || 800;
  const srcHeight = img.naturalHeight || img.height || 600;

  let scale = 1;
  const largest = Math.max(srcWidth, srcHeight);
  if (largest > maxDimension) {
    scale = maxDimension / largest;
  }

  let targetW = Math.max(1, Math.round(srcWidth * scale));
  let targetH = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("المتصفح لا يدعم معالجة الصور بالكانفاس.");
  }

  const renderAt = (w: number, h: number, mime: "image/webp" | "image/jpeg", q: number) => {
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const url = canvas.toDataURL(mime, q);
    // Some browsers fall back to image/png if image/webp is unsupported
    const actualFormat: "image/webp" | "image/jpeg" = url.startsWith("data:image/webp")
      ? "image/webp"
      : "image/jpeg";
    if (mime === "image/webp" && actualFormat !== "image/webp") {
      return {
        url: canvas.toDataURL("image/jpeg", q),
        format: "image/jpeg" as const,
      };
    }
    return { url, format: actualFormat };
  };

  let chosen = renderAt(targetW, targetH, "image/webp", initialQuality);
  let bytes = estimateDataUrlBytes(chosen.url);

  // Step down quality if over 200KB
  const qualitySteps = [0.6, 0.5, 0.42, 0.35];
  for (const q of qualitySteps) {
    if (bytes <= maxBytes) break;
    chosen = renderAt(targetW, targetH, chosen.format, q);
    bytes = estimateDataUrlBytes(chosen.url);
  }

  // Final dimension scale-down if still above 200KB
  if (bytes > maxBytes) {
    const shrinkFactor = Math.max(0.55, Math.sqrt(maxBytes / bytes) * 0.92);
    targetW = Math.max(320, Math.round(targetW * shrinkFactor));
    targetH = Math.max(240, Math.round(targetH * shrinkFactor));
    chosen = renderAt(targetW, targetH, "image/jpeg", 0.55);
    bytes = estimateDataUrlBytes(chosen.url);
  }

  return {
    dataUrl: chosen.url,
    compressedBytes: bytes,
    originalBytes: file.size,
    format: chosen.format,
  };
}
