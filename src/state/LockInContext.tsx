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
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useHabits } from "./HabitsContext";
import { createTaskEntryId, prependTaskLog, type TaskEntry } from "./habitsLog";

const LOCK_IN_MINUTES_KEY = "triptych.lockin.minutes";
const LOCK_IN_AUDIO_SRC = "/audio/lock-in-mode.mp3";
const MIN_MINUTES = 5;
const MAX_MINUTES = 180;
const WORK_STUDY_MIN = 5;
const WORK_STUDY_MAX = 100;

type LockInStatus = "running" | "completed";
export type LockInTarget = "read" | "write";
export type LockInExitIntent = "end" | "close";

type LockInSession = {
  id: string;
  target: LockInTarget;
  intention: string;
  plannedMinutes: number;
  plannedMs: number;
  startedAt: number;
  status: LockInStatus;
  interruptions: number;
  completedAt?: number;
  rewardTokens?: number;
  rewardError?: string | null;
};

type StartSessionInput = {
  minutes: number;
  target: LockInTarget;
  intention?: string;
};

type LockInContextValue = {
  active: boolean;
  running: boolean;
  completed: boolean;
  setupOpen: boolean;
  exitPromptOpen: boolean;
  exitIntent: LockInExitIntent;
  session: LockInSession | null;
  defaultMinutes: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  progress: number;
  audioMuted: boolean;
  audioPlaying: boolean;
  audioVolume: number;
  audioError: string | null;
  windowError: string | null;
  setupTarget: LockInTarget;
  openSetup: (target?: LockInTarget) => void;
  closeSetup: () => void;
  startSession: (input: StartSessionInput) => Promise<void>;
  requestEnd: () => void;
  cancelExit: () => void;
  confirmExit: () => Promise<void>;
  dismissCompleted: () => void;
  toggleAudio: () => Promise<void>;
  toggleMute: () => void;
  setAudioVolume: (volume: number) => void;
};

const LockInContext = createContext<LockInContextValue | null>(null);

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function loadDefaultMinutes(): number {
  if (typeof localStorage === "undefined") return 25;
  const stored = Number.parseInt(localStorage.getItem(LOCK_IN_MINUTES_KEY) || "", 10);
  return Number.isFinite(stored) ? clamp(stored, MIN_MINUTES, MAX_MINUTES) : 25;
}

function normalizeIntention(value: string | undefined): string {
  return (value || "").replace(/\s+/g, " ").trim();
}

function plannedReward(minutes: number): number {
  return clamp(Math.round(minutes), WORK_STUDY_MIN, WORK_STUDY_MAX);
}

function targetLabel(target: LockInTarget): string {
  return target === "read" ? "Reading Table" : "Typer";
}

function getAppWindowSafe() {
  try {
    return getCurrentWindow();
  } catch {
    return null;
  }
}

function playCompletionCue(muted: boolean, volume: number): void {
  if (muted || typeof window === "undefined") return;
  const AudioContextCtor =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return;
  try {
    const ctx = new AudioContextCtor();
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.05, volume * 0.42), ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.48);
    gain.connect(ctx.destination);

    [880, 1174].forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const start = ctx.currentTime + index * 0.18;
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequency, start);
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + 0.14);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 700);
  } catch {
    /* Completion cue is best-effort only. */
  }
}

type WindowBaseline = {
  wasAlwaysOnTop: boolean | null;
  wasClosable: boolean | null;
  wasFullscreen: boolean | null;
  applied: boolean;
};

export function LockInProvider({ children }: { children: ReactNode }) {
  const { add } = useHabits();
  const [session, setSession] = useState<LockInSession | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupTarget, setSetupTarget] = useState<LockInTarget>("read");
  const [exitPromptOpen, setExitPromptOpen] = useState(false);
  const [exitIntent, setExitIntent] = useState<LockInExitIntent>("end");
  const [defaultMinutes, setDefaultMinutes] = useState(loadDefaultMinutes);
  const [now, setNow] = useState(Date.now());
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioVolume, setAudioVolumeState] = useState(0.35);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [windowError, setWindowError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioMutedRef = useRef(audioMuted);
  const audioVolumeRef = useRef(audioVolume);
  const windowBaselineRef = useRef<WindowBaseline>({
    wasAlwaysOnTop: null,
    wasClosable: null,
    wasFullscreen: null,
    applied: false,
  });
  const sessionRef = useRef<LockInSession | null>(session);
  const exitIntentRef = useRef<LockInExitIntent>(exitIntent);
  const awayRef = useRef(false);
  const completionInFlightRef = useRef(false);

  useEffect(() => { sessionRef.current = session; }, [session]);
  useEffect(() => { exitIntentRef.current = exitIntent; }, [exitIntent]);
  useEffect(() => { audioMutedRef.current = audioMuted; }, [audioMuted]);
  useEffect(() => { audioVolumeRef.current = audioVolume; }, [audioVolume]);

  useEffect(() => {
    const appWindow = getAppWindowSafe();
    if (!appWindow) return;
    void appWindow.setClosable(true).catch(() => undefined);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = audioMuted;
  }, [audioMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = audioVolume;
  }, [audioVolume]);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    audioRef.current = null;
    setAudioPlaying(false);
  }, []);

  const startAudio = useCallback(async () => {
    stopAudio();
    setAudioError(null);
    const audio = new Audio(LOCK_IN_AUDIO_SRC);
    audio.loop = true;
    audio.muted = audioMutedRef.current;
    audio.volume = audioVolumeRef.current;
    audio.addEventListener("error", () => {
      setAudioError("Audio file missing or unreadable: public/audio/lock-in-mode.mp3");
      setAudioPlaying(false);
    });
    audioRef.current = audio;
    try {
      await audio.play();
      setAudioPlaying(true);
    } catch (e) {
      setAudioError(e instanceof Error ? e.message : "Audio playback failed.");
      setAudioPlaying(false);
    }
  }, [stopAudio]);

  const enableSoftLock = useCallback(async () => {
    const appWindow = getAppWindowSafe();
    if (!appWindow) {
      windowBaselineRef.current = {
        wasAlwaysOnTop: null,
        wasClosable: null,
        wasFullscreen: null,
        applied: false,
      };
      setWindowError("Window soft-lock unavailable outside Tauri.");
      return;
    }
    try {
      const [wasFullscreen, wasAlwaysOnTop, wasClosable] = await Promise.all([
        appWindow.isFullscreen().catch(() => null),
        appWindow.isAlwaysOnTop().catch(() => null),
        appWindow.isClosable().catch(() => null),
      ]);
      windowBaselineRef.current = { wasFullscreen, wasAlwaysOnTop, wasClosable, applied: true };
      await appWindow.setClosable(true).catch(() => undefined);
      await appWindow.setSimpleFullscreen(true).catch(() => undefined);
      await appWindow.setAlwaysOnTop(true).catch(() => undefined);
      await appWindow.setFocus().catch(() => undefined);
      setWindowError(null);
    } catch (e) {
      windowBaselineRef.current = {
        wasAlwaysOnTop: null,
        wasClosable: null,
        wasFullscreen: null,
        applied: false,
      };
      setWindowError(e instanceof Error ? e.message : "Window soft-lock unavailable.");
    }
  }, []);

  const restoreSoftLock = useCallback(async () => {
    const baseline = windowBaselineRef.current;
    if (!baseline.applied) return;
    const appWindow = getAppWindowSafe();
    if (!appWindow) return;
    await appWindow.setSimpleFullscreen(false).catch(() => undefined);
    await appWindow.setFullscreen(baseline.wasFullscreen ?? false).catch(() => undefined);
    await appWindow.setClosable(baseline.wasClosable ?? true).catch(() => undefined);
    if (baseline.wasAlwaysOnTop !== null) {
      await appWindow.setAlwaysOnTop(baseline.wasAlwaysOnTop).catch(() => undefined);
    } else {
      await appWindow.setAlwaysOnTop(false).catch(() => undefined);
    }
    windowBaselineRef.current = {
      wasAlwaysOnTop: null,
      wasClosable: null,
      wasFullscreen: null,
      applied: false,
    };
  }, []);

  const completeSession = useCallback(async (finished: LockInSession) => {
    if (completionInFlightRef.current) return;
    completionInFlightRef.current = true;
    stopAudio();
    playCompletionCue(audioMutedRef.current, audioVolumeRef.current);
    await restoreSoftLock();

    const reward = plannedReward(finished.plannedMinutes);
    let rewardTokens = 0;
    let rewardError: string | null = null;
    try {
      const ok = await add(reward);
      if (!ok) {
        rewardError = "Token reward could not be recorded.";
      } else {
        rewardTokens = reward;
        const entry: TaskEntry = {
          id: createTaskEntryId(),
          taskType: "Work/Study",
          tokens: reward,
          description: finished.intention
            ? `Lock-In · ${targetLabel(finished.target)} · ${finished.intention}`
            : `Lock-In · ${targetLabel(finished.target)} · White Room protocol`,
          timestamp: new Date().toISOString(),
        };
        await prependTaskLog(entry);
      }
    } catch (e) {
      rewardError = e instanceof Error ? e.message : String(e);
    }

    setSession((current) => current?.id === finished.id
      ? {
          ...current,
          status: "completed",
          completedAt: Date.now(),
          rewardTokens,
          rewardError,
        }
      : current,
    );
  }, [add, restoreSoftLock, stopAudio]);

  const elapsedSeconds = useMemo(() => {
    if (!session) return 0;
    const endpoint = session.completedAt ?? now;
    return Math.max(0, Math.floor((endpoint - session.startedAt) / 1000));
  }, [now, session]);

  const remainingSeconds = useMemo(() => {
    if (!session) return 0;
    return Math.max(0, Math.ceil((session.plannedMs - elapsedSeconds * 1000) / 1000));
  }, [elapsedSeconds, session]);

  const progress = useMemo(() => {
    if (!session) return 0;
    return clamp(elapsedSeconds / (session.plannedMs / 1000), 0, 1);
  }, [elapsedSeconds, session]);

  useEffect(() => {
    if (!session || session.status !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [session?.id, session?.status]);

  useEffect(() => {
    if (!session || session.status !== "running") return;
    if (elapsedSeconds * 1000 < session.plannedMs) return;
    void completeSession(session);
  }, [completeSession, elapsedSeconds, session]);

  useEffect(() => {
    if (!session || session.status !== "running") {
      awayRef.current = false;
      return;
    }

    const markAway = () => {
      if (awayRef.current) return;
      awayRef.current = true;
      setSession((current) => current?.id === session.id && current.status === "running"
        ? { ...current, interruptions: current.interruptions + 1 }
        : current,
      );
    };
    const markBack = () => {
      awayRef.current = false;
    };
    const onVisibility = () => {
      if (document.hidden) markAway();
      else markBack();
    };

    window.addEventListener("blur", markAway);
    window.addEventListener("focus", markBack);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", markAway);
      window.removeEventListener("focus", markBack);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session?.id, session?.status]);

  useEffect(() => {
    if (session?.status !== "running") return;
    const appWindow = getAppWindowSafe();
    if (!appWindow) return;
    let unlisten: (() => void) | null = null;
    let disposed = false;
    void appWindow.onCloseRequested((event) => {
      if (sessionRef.current?.status !== "running") return;
      event.preventDefault();
      setExitIntent("close");
      setExitPromptOpen(true);
    }).then((fn) => {
      if (disposed) fn();
      else unlisten = fn;
    }).catch(() => undefined);
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [session?.id, session?.status]);

  useEffect(() => {
    if (!session) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [session]);

  const openSetup = useCallback((target: LockInTarget = "read") => {
    if (session) return;
    setSetupTarget(target);
    setSetupOpen(true);
  }, [session]);

  const closeSetup = useCallback(() => {
    setSetupOpen(false);
  }, []);

  const startSession = useCallback(async ({ minutes, target, intention }: StartSessionInput) => {
    const plannedMinutes = clamp(Math.round(minutes), MIN_MINUTES, MAX_MINUTES);
    try {
      localStorage.setItem(LOCK_IN_MINUTES_KEY, String(plannedMinutes));
    } catch {
      /* ignore */
    }
    setDefaultMinutes(plannedMinutes);
    setSetupOpen(false);
    setExitPromptOpen(false);
    setExitIntent("end");
    setNow(Date.now());
    completionInFlightRef.current = false;
    const startedAt = Date.now();
    setSession({
      id: `${startedAt}-${Math.random().toString(36).slice(2, 8)}`,
      target,
      intention: normalizeIntention(intention),
      plannedMinutes,
      plannedMs: plannedMinutes * 60 * 1000,
      startedAt,
      status: "running",
      interruptions: 0,
    });
    void enableSoftLock();
    void startAudio();
  }, [enableSoftLock, startAudio]);

  const requestEnd = useCallback(() => {
    if (!session) return;
    setExitIntent("end");
    setExitPromptOpen(true);
  }, [session]);

  const cancelExit = useCallback(() => {
    setExitPromptOpen(false);
    setExitIntent("end");
  }, []);

  const confirmExit = useCallback(async () => {
    const shouldCloseWindow = exitIntentRef.current === "close";
    stopAudio();
    await restoreSoftLock();
    sessionRef.current = null;
    setExitPromptOpen(false);
    setSession(null);
    setExitIntent("end");
    completionInFlightRef.current = false;
    const appWindow = getAppWindowSafe();
    await appWindow?.setFocus().catch(() => undefined);
    if (shouldCloseWindow) {
      await appWindow?.close().catch(() => undefined);
    }
  }, [restoreSoftLock, stopAudio]);

  const dismissCompleted = useCallback(() => {
    setSession(null);
    completionInFlightRef.current = false;
  }, []);

  const toggleAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) {
      if (session?.status === "running") await startAudio();
      return;
    }
    if (audio.paused) {
      try {
        await audio.play();
        setAudioPlaying(true);
        setAudioError(null);
      } catch (e) {
        setAudioError(e instanceof Error ? e.message : "Audio playback failed.");
      }
    } else {
      audio.pause();
      setAudioPlaying(false);
    }
  }, [session?.status, startAudio]);

  const toggleMute = useCallback(() => {
    setAudioMuted((value) => !value);
  }, []);

  const setAudioVolume = useCallback((volume: number) => {
    setAudioVolumeState(clamp(volume, 0, 1));
  }, []);

  const value: LockInContextValue = {
    active: session !== null,
    running: session?.status === "running",
    completed: session?.status === "completed",
    setupOpen,
    exitPromptOpen,
    exitIntent,
    session,
    defaultMinutes,
    elapsedSeconds,
    remainingSeconds,
    progress,
    audioMuted,
    audioPlaying,
    audioVolume,
    audioError,
    windowError,
    setupTarget,
    openSetup,
    closeSetup,
    startSession,
    requestEnd,
    cancelExit,
    confirmExit,
    dismissCompleted,
    toggleAudio,
    toggleMute,
    setAudioVolume,
  };

  return (
    <LockInContext.Provider value={value}>
      {children}
    </LockInContext.Provider>
  );
}

export function useLockIn(): LockInContextValue {
  const ctx = useContext(LockInContext);
  if (!ctx) throw new Error("useLockIn must be used inside <LockInProvider>");
  return ctx;
}
