import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Crosshair,
  Pause,
  Play,
  Timer,
  Type,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useLockIn, type LockInTarget } from "../state/LockInContext";

function clampMinutes(value: number): number {
  return Math.max(5, Math.min(180, Math.round(value)));
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function targetLabel(target: LockInTarget): string {
  return target === "read" ? "Reading Table" : "Typer";
}

export function LockInStartButton({ target = "read" }: { target?: LockInTarget }) {
  const { openSetup } = useLockIn();
  return (
    <button
      type="button"
      onClick={() => openSetup(target)}
      className="app-action text-sm font-mono uppercase tracking-widest flex items-center gap-1 cursor-pointer hover:underline"
      title="Start Lock-In"
      aria-label="Start Lock-In"
    >
      <Crosshair size={16} /> <span className="app-action-label">Lock-In</span>
    </button>
  );
}

export function LockInBar() {
  const {
    audioError,
    audioMuted,
    audioPlaying,
    audioVolume,
    completed,
    progress,
    remainingSeconds,
    requestEnd,
    running,
    session,
    setAudioVolume,
    toggleAudio,
    toggleMute,
    windowError,
  } = useLockIn();

  if (!session) return null;

  return (
    <header className="lock-in-bar shrink-0 border-b-2 border-black bg-white text-black">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-5 py-3">
        <div className="min-w-0">
          <div className="font-mono text-[0.65rem] uppercase tracking-[0.32em] opacity-60">
            White Room · {targetLabel(session.target)}
          </div>
          <div className="font-serif text-lg italic truncate">
            {session.intention || "Lock-In protocol"}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Timer size={18} />
          <div className="font-mono text-3xl tabular-nums tracking-widest leading-none">
            {completed ? "00:00" : formatClock(remainingSeconds)}
          </div>
          <div className="font-mono text-[0.62rem] uppercase tracking-widest opacity-60">
            {completed ? "complete" : `${session.plannedMinutes} min`}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 min-w-0">
          {running && (
            <>
              <button
                type="button"
                onClick={() => void toggleAudio()}
                className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
                title={audioPlaying ? "Pause audio" : "Play audio"}
                aria-label={audioPlaying ? "Pause audio" : "Play audio"}
              >
                {audioPlaying ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
                title={audioMuted ? "Unmute audio" : "Mute audio"}
                aria-label={audioMuted ? "Unmute audio" : "Mute audio"}
              >
                {audioMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audioVolume}
                onChange={(e) => setAudioVolume(Number(e.target.value))}
                className="w-24 accent-black"
                title="Audio volume"
                aria-label="Audio volume"
              />
            </>
          )}
          <div className="hidden lg:flex flex-col items-end min-w-0 font-mono text-[0.58rem] uppercase tracking-widest opacity-60">
            <span>{session.interruptions} interruptions</span>
            {(audioError || windowError) && (
              <span className="truncate max-w-[15rem]" title={audioError || windowError || undefined}>
                {audioError ? "audio unavailable" : "window soft-lock unavailable"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={requestEnd}
            className="lock-in-invert px-4 py-2 border border-black bg-black text-white font-mono text-[0.65rem] uppercase tracking-widest transition-opacity hover:opacity-80"
          >
            {completed ? "Leave" : "End"}
          </button>
        </div>
      </div>
      <div className="h-1 bg-white border-t border-black">
        <div className="h-full bg-black transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
      </div>
    </header>
  );
}

export function LockInDialogs() {
  return (
    <>
      <LockInSetupDialog />
      <LockInExitDialog />
      <LockInCompleteDialog />
    </>
  );
}

function LockInSetupDialog() {
  const { closeSetup, defaultMinutes, setupOpen, setupTarget, startSession } = useLockIn();
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [target, setTarget] = useState<LockInTarget>(setupTarget);
  const [intention, setIntention] = useState("");

  useEffect(() => {
    if (!setupOpen) return;
    setMinutes(defaultMinutes);
    setTarget(setupTarget);
    setIntention("");
  }, [defaultMinutes, setupOpen, setupTarget]);

  if (!setupOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white text-black flex items-center justify-center p-6" role="dialog" aria-modal="true">
      <form
        className="w-full max-w-xl border-2 border-black bg-white shadow-[8px_8px_0_0_rgba(0,0,0,1)]"
        onSubmit={(e) => {
          e.preventDefault();
          void startSession({ minutes, target, intention });
        }}
      >
        <div className="flex items-center justify-between border-b-2 border-black px-5 py-4">
          <div>
            <div className="font-mono uppercase tracking-[0.32em] text-[0.65rem] opacity-60">
              White Room
            </div>
            <h2 className="m-0 font-serif text-3xl italic">Lock-In protocol</h2>
          </div>
          <button
            type="button"
            onClick={closeSetup}
            className="p-2 border border-black hover:bg-black hover:text-white transition-colors"
            aria-label="Close"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 grid gap-5">
          <div className="grid gap-2">
            <span className="font-mono uppercase tracking-widest text-[0.65rem] opacity-70">
              Target tab
            </span>
            <div className="grid grid-cols-2 border border-black">
              {(
                [
                  { id: "read" as const, label: "Reading Table", icon: BookOpen },
                  { id: "write" as const, label: "Typer", icon: Type },
                ]
              ).map(({ id, label, icon: Icon }, index) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTarget(id)}
                  aria-pressed={target === id}
                  className={[
                    "flex items-center justify-center gap-2 px-4 py-3 font-mono uppercase tracking-widest text-[0.68rem] transition-colors",
                    index === 0 ? "border-r border-black" : "",
                    target === id
                      ? "lock-in-target-active bg-black text-white"
                      : "bg-white text-black hover:bg-black hover:text-white",
                  ].join(" ")}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="grid gap-2">
            <span className="font-mono uppercase tracking-widest text-[0.65rem] opacity-70">
              Focus minutes
            </span>
            <input
              type="number"
              min={5}
              max={180}
              value={minutes}
              onChange={(e) => setMinutes(clampMinutes(Number(e.target.value)))}
              className="border border-black bg-white text-black font-mono text-4xl tabular-nums px-4 py-3 outline-none focus:bg-black focus:text-white"
            />
          </label>

          <label className="grid gap-2">
            <span className="font-mono uppercase tracking-widest text-[0.65rem] opacity-70">
              Intention
            </span>
            <input
              type="text"
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              placeholder="e.g. Draft chapter 12"
              className="border border-black bg-white text-black font-serif text-lg px-4 py-3 outline-none placeholder:opacity-40 focus:bg-black focus:text-white"
            />
          </label>

          <div className="border border-black p-3 font-mono text-[0.65rem] uppercase tracking-widest leading-relaxed">
            Triptych will switch to {targetLabel(target)}, hide app navigation, loop 40Hz audio, and record a reward only when complete.
          </div>
        </div>

        <div className="flex border-t-2 border-black">
          <button
            type="button"
            onClick={closeSetup}
            className="flex-1 px-5 py-4 font-mono uppercase tracking-widest text-xs hover:bg-black hover:text-white transition-colors border-r border-black"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="lock-in-invert flex-1 px-5 py-4 font-mono uppercase tracking-widest text-xs bg-black text-white hover:opacity-80 transition-opacity"
          >
            Start
          </button>
        </div>
      </form>
    </div>
  );
}

function LockInExitDialog() {
  const { cancelExit, confirmExit, completed, exitIntent, exitPromptOpen, session } = useLockIn();

  if (!exitPromptOpen || !session) return null;
  const closingApp = exitIntent === "close";

  return (
    <div className="fixed inset-0 z-[60] bg-white/95 text-black flex items-center justify-center p-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-md border-2 border-black bg-white shadow-[8px_8px_0_0_rgba(0,0,0,1)]">
        <div className="border-b-2 border-black px-5 py-4 flex items-center gap-3">
          <AlertTriangle size={18} />
          <div className="font-mono uppercase tracking-widest text-sm">
            {closingApp ? "Close Triptych" : completed ? "Leave White Room" : "End lock-in early"}
          </div>
        </div>
        <div className="p-5 font-serif text-lg leading-relaxed">
          {closingApp && completed
            ? "The protocol is complete. Close Triptych now?"
            : closingApp
              ? "Closing now will restore the window and skip the Lock-In reward."
              : completed
            ? "The protocol is complete. Leave the White Room and return to Triptych?"
            : "Ending before the timer completes will restore the app without recording a reward."}
        </div>
        <div className="flex border-t-2 border-black">
          <button
            type="button"
            onClick={cancelExit}
            className="flex-1 px-5 py-4 font-mono uppercase tracking-widest text-xs hover:bg-black hover:text-white transition-colors border-r border-black"
          >
            Stay
          </button>
          <button
            type="button"
            onClick={() => void confirmExit()}
            className="lock-in-invert flex-1 px-5 py-4 font-mono uppercase tracking-widest text-xs bg-black text-white hover:opacity-80 transition-opacity"
          >
            {closingApp ? "Close app" : completed ? "Leave" : "End anyway"}
          </button>
        </div>
      </div>
    </div>
  );
}

function LockInCompleteDialog() {
  const { completed, dismissCompleted, session } = useLockIn();

  if (!completed || !session) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white/92 text-black flex items-center justify-center p-6" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg border-2 border-black bg-white shadow-[8px_8px_0_0_rgba(0,0,0,1)]">
        <div className="border-b-2 border-black px-5 py-4 flex items-center gap-3">
          <Check size={18} />
          <div>
            <div className="font-mono uppercase tracking-[0.32em] text-[0.62rem] opacity-60">
              Protocol complete
            </div>
            <h2 className="m-0 font-serif text-3xl italic">White Room released</h2>
          </div>
        </div>
        <div className="grid grid-cols-3 border-b-2 border-black">
          <div className="p-4 border-r border-black">
            <div className="font-mono text-[0.58rem] uppercase tracking-widest opacity-60">Duration</div>
            <div className="font-mono text-2xl tabular-nums">{session.plannedMinutes}</div>
          </div>
          <div className="p-4 border-r border-black">
            <div className="font-mono text-[0.58rem] uppercase tracking-widest opacity-60">Tokens</div>
            <div className="font-mono text-2xl tabular-nums">+{session.rewardTokens ?? 0}</div>
          </div>
          <div className="p-4">
            <div className="font-mono text-[0.58rem] uppercase tracking-widest opacity-60">Interruptions</div>
            <div className="font-mono text-2xl tabular-nums">{session.interruptions}</div>
          </div>
        </div>
        {session.rewardError && (
          <div className="border-b border-black p-4 font-mono text-xs leading-relaxed">
            <span className="font-bold">Reward note: </span>
            {session.rewardError}
          </div>
        )}
        <div className="p-5">
          <button
            type="button"
            onClick={dismissCompleted}
            className="lock-in-invert w-full border-2 border-black bg-black text-white py-4 font-mono uppercase tracking-widest text-xs hover:opacity-80 transition-opacity"
          >
            Return to Triptych
          </button>
        </div>
      </div>
    </div>
  );
}
