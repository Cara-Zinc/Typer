// useTodayStats.ts — Exposes real per-local-day stats from ActivityContext.
//
// Replaces the previous token-based rough approximations with actual tracked
// words written (Typer + Markdown editor), distinct pages read (Reading Table),
// real active reading time, real local-day tokens earned, and real activity streak.

import { useActivity, type LastSessionMeta } from "../../state/ActivityContext";

export type TodayStats = {
  words: number;
  pages: number;
  /** Exact active reading seconds today. */
  readSeconds: number;
  /** Whole minutes read today (derived from readSeconds). */
  minutes: number;
  /** Consecutive local days with real writing, reading, or logged tasks. */
  streak: number;
  /** Real tokens earned in Habits today (local calendar day). */
  tokensToday: number;
  /** Local YYYY-MM-DD key representing "today" in the user's system timezone. */
  todayKey: string;
  /** System IANA timezone name (e.g. "Asia/Shanghai", "America/Los_Angeles"). */
  timeZone: string;
  /** Human-readable UTC offset (e.g. "UTC+8", "UTC-8"). */
  utcOffset: string;
  /** Most recent reading/writing session metadata for the Home Resume strip. */
  lastSession: LastSessionMeta;
  loaded: boolean;
};

export function useTodayStats(): TodayStats {
  const {
    today,
    tokensToday,
    streak,
    todayKey,
    timeZone,
    utcOffset,
    lastSession,
    loaded,
  } = useActivity();

  return {
    words: today.wordsWritten,
    pages: today.pagesRead,
    readSeconds: today.readSeconds,
    minutes: Math.floor(today.readSeconds / 60),
    streak,
    tokensToday,
    todayKey,
    timeZone,
    utcOffset,
    lastSession,
    loaded,
  };
}
