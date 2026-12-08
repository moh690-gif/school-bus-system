/**
 * Input sanitization, Arabic numeral normalization, and strict validation utilities.
 */

export function normalizeDigits(input: string): string {
  if (!input) return "";
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function sanitizeText(input: string, maxLength = 240): string {
  if (!input) return "";
  return input
    .replace(/[<>`]/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function sanitizePhoneInput(raw: string): string {
  return normalizeDigits(raw).replace(/[^\d+]/g, "").slice(0, 14);
}

export function normalizeSaudiPhone(raw: string): string {
  const digits = normalizeDigits(raw).replace(/\D/g, "");
  if (digits.startsWith("9665") && digits.length === 12) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith("009665") && digits.length === 14) {
    return `0${digits.slice(5)}`;
  }
  if (digits.length === 9 && digits.startsWith("5")) {
    return `0${digits}`;
  }
  return digits;
}

export function isValidSaudiPhone(raw: string): boolean {
  const normalized = normalizeSaudiPhone(raw);
  return /^05\d{8}$/.test(normalized);
}

export function isSafeImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.startsWith("/") ||
    url.startsWith("data:image/jpeg;") ||
    url.startsWith("data:image/png;") ||
    url.startsWith("data:image/webp;") ||
    url.startsWith("https://")
  );
}

export function validateSpreadsheetFile(file: File): {
  valid: boolean;
  error?: string;
} {
  if (!file) return { valid: false, error: "لم يتم اختيار ملف." };
  const name = (file.name || "").toLowerCase();
  const validExt =
    name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv");
  if (!validExt) {
    return {
      valid: false,
      error: "يرجى اختيار ملف بصيغة .xlsx أو .xls أو .csv فقط.",
    };
  }
  if (file.size > 10 * 1024 * 1024) {
    return {
      valid: false,
      error: "حجم ملف البيانات يتجاوز الحد المسموح (10 ميجابايت).",
    };
  }
  return { valid: true };
}
