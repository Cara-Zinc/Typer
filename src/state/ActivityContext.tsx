// ActivityContext.tsx — Real, persisted per-local-day activity ledger.
//
// Tracks genuine user activity across Triptych using the user's local system
// timezone (00:00:00.000 → 23:59:59.999 local calendar day):
//   - wordsWritten : real positive word deltas from Typer & Markdown editor
//   - pagesRead    : distinct pages/screens read in Reading Table
//   - readSeconds  : real active reading seconds while Reading Table is visible
//   - tokensToday  : real tokens logged in Habits task_log.json for today
//   - streak       : consecutive local days (ending today) with any real activity
//
// Persisted to habits/activity_log.json alongside habits/task_log.json.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { exists, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { habitsFile } from "./habitsPaths";
import { HABITS_LOG_UPDATED_EVENT } from "./habitsLog";
import {
  getSystemTimeZone,
  getUtcOffsetLabel,
  localDayKey,
  localDayRange,
  shiftLocalDayKey,
} from "../utils/date";

const ACTIVITY_LOG_FILE = "activity_log.json";
const TASK_LOG_FILE = "task_log.json";
const MAX_STORED_DAYS = 180;
const STREAK_CAP = 365;

export type DailyActivity = {
  wordsWritten: number;
  pagesRead: number;
  readSeconds: number;
  visitedPages: string[];
};

export type LastSessionMeta = {
  lastRead?: {
    title: string;
    location: string;
    updatedAt: string;
  };
  lastWrite?: {
    title: string;
    words: number;
    updatedAt: string;
  };
};

type ActivityStore = {
  days: Record<string, DailyActivity>;
  lastSession: LastSessionMeta;
};

type TaskEntry = {
  id: string;
  taskType: string;
  tokens: number;
  description: string;
  timestamp: string;
};

const EMPTY_DAY: DailyActivity = {
  wordsWritten: 0,
  pagesRead: 0,
  readSeconds: 0,
  visitedPages: [],
};

const EMPTY_STORE: ActivityStore = {
  days: {},
  lastSession: {},
};

function sanitizeDay(raw: Partial<DailyActivity> | undefined): DailyActivity {
  const visited = Array.isArray(raw?.visitedPages)
    ? raw.visitedPages.filter((p): p is string => typeof p === "string")
    : [];
  const pagesRead =
    typeof raw?.pagesRead === "number" && Number.isFinite(raw.pagesRead)
      ? Math.max(0, Math.floor(raw.pagesRead), visited.length)
      : visited.length;
  return {
    wordsWritten:
      typeof raw?.wordsWritten === "number" && Number.isFinite(raw.wordsWritten)
        ? Math.max(0, Math.floor(raw.wordsWritten))
        : 0,
    pagesRead,
    readSeconds:
      typeof raw?.readSeconds === "number" && Number.isFinite(raw.readSeconds)
        ? Math.max(0, Math.floor(raw.readSeconds))
        : 0,
    visitedPages: visited,
  };
}

function pruneOldDays(days: Record<string, DailyActivity>): Record<string, DailyActivity> {
  const keys = Object.keys(days).sort();
  if (keys.length <= MAX_STORED_DAYS) return days;
  const keep = new Set(keys.slice(keys.length - MAX_STORED_DAYS));
  const pruned: Record<string, DailyActivity> = {};
  for (const k of keys) {
    if (keep.has(k)) pruned[k] = days[k];
  }
  return pruned;
}

async function readActivityStore(): Promise<ActivityStore> {
  const path = await habitsFile(ACTIVITY_LOG_FILE);
  if (!(await exists(path))) return EMPTY_STORE;
  try {
    const raw = await readTextFile(path);
    const parsed = JSON.parse(raw) as Partial<ActivityStore>;
    const days: Record<string, DailyActivity> = {};
    if (parsed.days && typeof parsed.days === "object") {
      for (const [k, v] of Object.entries(parsed.days)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) {
          days[k] = sanitizeDay(v);
        }
      }
    }
    return {
      days,
      lastSession: parsed.lastSession && typeof parsed.lastSession === "object" ? parsed.lastSession : {},
    };
  } catch {
    return EMPTY_STORE;
  }
}

async function writeActivityStore(store: ActivityStore): Promise<void> {
  const path = await habitsFile(ACTIVITY_LOG_FILE);
  const toSave: ActivityStore = {
    days: pruneOldDays(store.days),
    lastSession: store.lastSession,
  };
  await writeTextFile(path, JSON.stringify(toSave, null, 2));
}

async function readTaskEntries(): Promise<TaskEntry[]> {
  const path = await habitsFile(TASK_LOG_FILE);
  if (!(await exists(path))) return [];
  try {
    const raw = await readTextFile(path);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TaskEntry[]) : [];
  } catch {
    return [];
  }
}

function hasDayActivity(day: DailyActivity | undefined, tokens: number): boolean {
  if (tokens > 0) return true;
  if (!day) return false;
  return day.wordsWritten > 0 || day.pagesRead > 0 || day.readSeconds > 0;
}

export type ActivityContextValue = {
  loaded: boolean;
  todayKey: string;
  timeZone: string;
  utcOffset: string;
  today: DailyActivity;
  tokensToday: number;
  streak: number;
  lastSession: LastSessionMeta;
  recordWordsWritten: (delta: number, meta?: { title?: string; totalWords?: number }) => void;
  recordPageVisited: (pageKey: string, meta?: { title?: string; location?: string }) => void;
  recordReadingSeconds: (deltaSeconds: number, meta?: { title?: string; location?: string }) => void;
  updateLastWrite: (title: string, totalWords: number) => void;
  refreshTaskLog: () => Promise<void>;
};

const ActivityContext = createContext<ActivityContextValue | null>(null);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<ActivityStore>(EMPTY_STORE);
  const [taskEntries, setTaskEntries] = useState<TaskEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [todayKey, setTodayKey] = useState<string>(() => localDayKey());
  const [timeZone, setTimeZone] = useState<string>(() => getSystemTimeZone());
  const [utcOffset, setUtcOffset] = useState<string>(() => getUtcOffsetLabel());

  const storeRef = useRef<ActivityStore>(EMPTY_STORE);
  const writeLockRef = useRef<Promise<void>>(Promise.resolve());
  const persistTimerRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);

  const flushStore = useCallback(async () => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    const snapshot = storeRef.current;
    let release!: () => void;
    const next = new Promise<void>((r) => (release = r));
    const prev = writeLockRef.current;
    writeLockRef.current = next;
    await prev;
    try {
      await writeActivityStore(snapshot);
    } catch {
      /* ignore write errors in restricted storage */
    } finally {
      release();
    }
  }, []);

  const schedulePersist = useCallback(() => {
    dirtyRef.current = true;
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null;
      void flushStore();
    }, 600);
  }, [flushStore]);

  const refreshTaskLog = useCallback(async () => {
    try {
      setTaskEntries(await readTaskEntries());
    } catch {
      setTaskEntries([]);
    }
  }, []);

  // Sync local calendar day & system timezone at midnight rollover + focus/visibility.
  const syncClock = useCallback(() => {
    const now = new Date();
    const nextKey = localDayKey(now);
    setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
    setTimeZone(getSystemTimeZone());
    setUtcOffset(getUtcOffsetLabel(now));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [activity, tasks] = await Promise.all([readActivityStore(), readTaskEntries()]);
      if (cancelled) return;
      storeRef.current = activity;
      setStore(activity);
      setTaskEntries(tasks);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Midnight rollover timer + visibility/focus catch-up + flush before page hide.
  useEffect(() => {
    let midnightTimeout: number | null = null;
    const armMidnight = () => {
      if (midnightTimeout !== null) window.clearTimeout(midnightTimeout);
      const { msUntilNextDay } = localDayRange();
      midnightTimeout = window.setTimeout(() => {
        syncClock();
        armMidnight();
      }, msUntilNextDay + 500);
    };
    armMidnight();

    const interval = window.setInterval(syncClock, 60_000);
    const onVisibility = () => {
      if (document.hidden) {
        void flushStore();
      } else {
        syncClock();
        void refreshTaskLog();
      }
    };
    const onFocus = () => {
      syncClock();
      void refreshTaskLog();
    };
    const onPageHide = () => {
      void flushStore();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);
    window.addEventListener(HABITS_LOG_UPDATED_EVENT, refreshTaskLog);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      if (midnightTimeout !== null) window.clearTimeout(midnightTimeout);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(HABITS_LOG_UPDATED_EVENT, refreshTaskLog);
      window.removeEventListener("pagehide", onPageHide);
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
      void flushStore();
    };
  }, [syncClock, flushStore, refreshTaskLog]);

  const mutateStore = useCallback(
    (updater: (prev: ActivityStore, key: string) => ActivityStore | null) => {
      const key = localDayKey();
      if (key !== todayKey) {
        setTodayKey(key);
        setTimeZone(getSystemTimeZone());
        setUtcOffset(getUtcOffsetLabel());
      }
      const next = updater(storeRef.current, key);
      if (!next) return;
      storeRef.current = next;
      setStore(next);
      schedulePersist();
    },
    [todayKey, schedulePersist],
  );

  const recordWordsWritten = useCallback(
    (delta: number, meta?: { title?: string; totalWords?: number }) => {
      const cleanDelta = Math.floor(delta);
      if (cleanDelta <= 0 && !meta?.title) return;
      const nowIso = new Date().toISOString();
      mutateStore((prev, key) => {
        const day = prev.days[key] ?? EMPTY_DAY;
        const nextDay: DailyActivity =
          cleanDelta > 0 ? { ...day, wordsWritten: day.wordsWritten + cleanDelta } : day;
        const nextLastWrite = meta?.title
          ? {
              title: meta.title,
              words: meta.totalWords ?? prev.lastSession.lastWrite?.words ?? 0,
              updatedAt: nowIso,
            }
          : prev.lastSession.lastWrite;
        return {
          days: cleanDelta > 0 ? { ...prev.days, [key]: nextDay } : prev.days,
          lastSession: { ...prev.lastSession, lastWrite: nextLastWrite },
        };
      });
    },
    [mutateStore],
  );

  const updateLastWrite = useCallback(
    (title: string, totalWords: number) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const nowIso = new Date().toISOString();
      mutateStore((prev) => {
        const current = prev.lastSession.lastWrite;
        if (current && current.title === cleanTitle && current.words === totalWords) {
          return null;
        }
        return {
          ...prev,
          lastSession: {
            ...prev.lastSession,
            lastWrite: { title: cleanTitle, words: totalWords, updatedAt: nowIso },
          },
        };
      });
    },
    [mutateStore],
  );

  const recordPageVisited = useCallback(
    (pageKey: string, meta?: { title?: string; location?: string }) => {
      if (!pageKey) return;
      const nowIso = new Date().toISOString();
      mutateStore((prev, key) => {
        const day = prev.days[key] ?? EMPTY_DAY;
        const already = day.visitedPages.includes(pageKey);
        const nextLastRead = meta?.title
          ? {
              title: meta.title,
              location: meta.location ?? "",
              updatedAt: nowIso,
            }
          : prev.lastSession.lastRead;
        if (
          already &&
          prev.lastSession.lastRead?.title === nextLastRead?.title &&
          prev.lastSession.lastRead?.location === nextLastRead?.location
        ) {
          return null;
        }
        const nextVisited = already ? day.visitedPages : [...day.visitedPages, pageKey];
        const nextDay: DailyActivity = already
          ? day
          : {
              ...day,
              visitedPages: nextVisited,
              pagesRead: day.pagesRead + 1,
            };
        return {
          days: already ? prev.days : { ...prev.days, [key]: nextDay },
          lastSession: { ...prev.lastSession, lastRead: nextLastRead },
        };
      });
    },
    [mutateStore],
  );

  const recordReadingSeconds = useCallback(
    (deltaSeconds: number, meta?: { title?: string; location?: string }) => {
      const secs = Math.floor(deltaSeconds);
      if (secs <= 0) return;
      const nowIso = new Date().toISOString();
      mutateStore((prev, key) => {
        const day = prev.days[key] ?? EMPTY_DAY;
        const nextDay: DailyActivity = {
          ...day,
          readSeconds: day.readSeconds + secs,
        };
        const nextLastRead = meta?.title
          ? {
              title: meta.title,
              location: meta.location ?? prev.lastSession.lastRead?.location ?? "",
              updatedAt: nowIso,
            }
          : prev.lastSession.lastRead;
        return {
          days: { ...prev.days, [key]: nextDay },
          lastSession: { ...prev.lastSession, lastRead: nextLastRead },
        };
      });
    },
    [mutateStore],
  );

  // Aggregate Habits task_log tokens strictly by local calendar day key.
  const tokensByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of taskEntries) {
      const d = new Date(entry.timestamp);
      if (Number.isNaN(d.getTime())) continue;
      const key = localDayKey(d);
      map.set(key, (map.get(key) ?? 0) + (typeof entry.tokens === "number" ? entry.tokens : 0));
    }
    return map;
  }, [taskEntries]);

  const tokensToday = tokensByDay.get(todayKey) ?? 0;
  const today = store.days[todayKey] ?? EMPTY_DAY;

  // Consecutive local days (inclusive of today) with any real writing, reading, or habit task.
  const streak = useMemo(() => {
    let count = 0;
    let cursor = todayKey;
    for (let i = 0; i < STREAK_CAP; i++) {
      const dayActivity = store.days[cursor];
      const dayTokens = tokensByDay.get(cursor) ?? 0;
      if (!hasDayActivity(dayActivity, dayTokens)) break;
      count += 1;
      cursor = shiftLocalDayKey(cursor, -1);
    }
    return count;
  }, [store.days, tokensByDay, todayKey]);

  const value = useMemo<ActivityContextValue>(
    () => ({
      loaded,
      todayKey,
      timeZone,
      utcOffset,
      today,
      tokensToday,
      streak,
      lastSession: store.lastSession,
      recordWordsWritten,
      recordPageVisited,
      recordReadingSeconds,
      updateLastWrite,
      refreshTaskLog,
    }),
    [
      loaded,
      todayKey,
      timeZone,
      utcOffset,
      today,
      tokensToday,
      streak,
      store.lastSession,
      recordWordsWritten,
      recordPageVisited,
      recordReadingSeconds,
      updateLastWrite,
      refreshTaskLog,
    ],
  );

  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity(): ActivityContextValue {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error("useActivity must be used inside <ActivityProvider>");
  return ctx;
}
