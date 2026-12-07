// date.ts — Local system timezone & calendar day boundary utilities.
//
// All "today" boundaries use the user's system timezone / region (00:00:00.000
// to 23:59:59.999 local time) rather than UTC.

const pad2 = (n: number) => n.toString().padStart(2, "0");

/** Format an ISO timestamp as local YYYY-MM-DD. */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return localDayKey(d);
}

/** Local calendar day key in YYYY-MM-DD (based on system timezone). */
export function localDayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Step a YYYY-MM-DD local day key backward by `days` calendar days safely
 * across Daylight Saving Time transitions (anchors at local noon).
 */
export function shiftLocalDayKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split("-").map(Number);
  const anchor = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
  anchor.setDate(anchor.getDate() + deltaDays);
  return localDayKey(anchor);
}

/** Exact local start/end boundaries for the day containing `date`. */
export function localDayRange(date: Date = new Date()): {
  dayKey: string;
  start: Date;
  end: Date;
  msUntilNextDay: number;
} {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const start = new Date(y, m, d, 0, 0, 0, 0);
  const nextStart = new Date(y, m, d + 1, 0, 0, 0, 0);
  const end = new Date(nextStart.getTime() - 1);
  const msUntilNextDay = Math.max(1000, nextStart.getTime() - date.getTime());
  return { dayKey: localDayKey(date), start, end, msUntilNextDay };
}

/** System IANA time zone name (e.g. "Asia/Shanghai", "America/Los_Angeles"). */
export function getSystemTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) return tz;
  } catch {
    /* ignore */
  }
  return getUtcOffsetLabel();
}

/** Human-readable local UTC offset (e.g. "UTC+8", "UTC-8", "UTC+5:30"). */
export function getUtcOffsetLabel(date: Date = new Date()): string {
  // getTimezoneOffset() is minutes behind UTC (e.g. -480 for UTC+8, +480 for UTC-8).
  const totalMinutes = -date.getTimezoneOffset();
  const sign = totalMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(totalMinutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins === 0 ? `UTC${sign}${hours}` : `UTC${sign}${hours}:${pad2(mins)}`;
}

/** 24-hour local HH:MM string. */
export function formatLocalTime(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** Honest human-readable reading duration from exact seconds. */
export function formatDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  if (secs === 0) return "0m";
  if (secs < 60) return `${secs}s`;
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/**
 * Counts words accurately for both Latin/numeric scripts and CJK text
 * (each CJK ideograph / kana / hangul counts as 1 word; Latin/numeric tokens
 * count as 1 word).
 */
export function countWords(text: string): number {
  if (!text) return 0;
  const cjk = text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g);
  const withoutCjk = text.replace(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g, " ");
  const latin = withoutCjk.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return (cjk?.length ?? 0) + (latin?.length ?? 0);
}
