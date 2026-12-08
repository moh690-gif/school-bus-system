export const RIYADH_TIME_ZONE = "Asia/Riyadh";

/**
 * Returns the current (or given) calendar date in Saudi Arabia (Asia/Riyadh)
 * formatted strictly as YYYY-MM-DD, independent of UTC or device timezone.
 */
export function getRiyadhDateISO(dateInput: Date | number | string = new Date()): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: RIYADH_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: RIYADH_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Returns a YYYY-MM-DD date string N days from now in Asia/Riyadh timezone.
 */
export function getRiyadhFutureDateISO(daysFromNow: number): string {
  const future = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  return getRiyadhDateISO(future);
}

/**
 * Returns the upcoming 27th of the month (YYYY-MM-27) in Asia/Riyadh timezone.
 * If today is on or before the 27th, returns this month's 27th; otherwise next month's 27th.
 */
export function getNext27thRiyadhISO(dateInput: Date | number | string = new Date()): string {
  const todayISO = getRiyadhDateISO(dateInput);
  const [yearStr, monthStr, dayStr] = todayISO.split("-");
  let year = Number(yearStr);
  let month = Number(monthStr);
  const day = Number(dayStr);

  if (day > 27) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-27`;
}

/**
 * Formats a time label (HH:MM) in Arabic locale fixed to Asia/Riyadh timezone.
 */
export function formatRiyadhTime(dateInput: Date | number | string = new Date()): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("ar-SA", {
    timeZone: RIYADH_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formats a full date & time string in Arabic locale fixed to Asia/Riyadh timezone.
 */
export function formatRiyadhDateTime(
  dateInput: Date | number | string = new Date()
): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return String(dateInput || "");
  return date.toLocaleString("ar-SA", {
    timeZone: RIYADH_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Formats a date-only string (e.g. YYYY-MM-DD or ISO timestamp) in Asia/Riyadh timezone.
 */
export function formatRiyadhDate(dateInput: Date | number | string): string {
  if (!dateInput) return "";
  const str = String(dateInput).trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(str)
    ? new Date(`${str}T12:00:00+03:00`)
    : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleDateString("ar-SA", {
    timeZone: RIYADH_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
