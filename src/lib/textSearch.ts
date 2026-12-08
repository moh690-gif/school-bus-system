const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

/**
 * Normalizes Arabic & Latin text for forgiving, accurate search:
 * - Converts Arabic-Indic digits (٠-٩ / ۰-۹) to ASCII 0-9
 * - Removes Arabic diacritics and tatweel
 * - Unifies Alef forms (أ إ آ ٱ -> ا), Ta Marbuta (ة -> ه), and Alef Maksura (ى -> ي)
 * - Collapses extra whitespace and lowercases Latin text
 */
export function normalizeArabicText(value: string | null | undefined): string {
  if (!value) return "";
  return String(value)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks whether all space-separated tokens in the normalized query match
 * anywhere across the provided searchable fields.
 */
export function matchesSearchTokens(
  query: string,
  fields: Array<string | number | null | undefined>
): boolean {
  const normalizedQuery = normalizeArabicText(query);
  if (!normalizedQuery) return true;

  const haystack = normalizeArabicText(
    fields
      .filter((f) => f !== null && f !== undefined && String(f).trim() !== "")
      .join(" ")
  );
  if (!haystack) return false;

  const tokens = normalizedQuery.split(" ").filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}
