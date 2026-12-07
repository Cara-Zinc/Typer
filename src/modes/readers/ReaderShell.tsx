import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import {
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  Minus,
  Moon,
  Plus,
  Square,
  Sun,
  Timer,
} from "lucide-react";
import { formatReadingTime } from "./useReadingTimer";

export type SplitMode = 1 | 2;
export type ReaderTheme = "light" | "dark";
/** Palette axis, orthogonal to the light/dark mode axis.
 *  mono = the B/W identity; sepia = warm eye-care (cream / dark warm-gray). */
export type ReaderPalette = "mono" | "sepia";

export const FONT_SCALE_MIN = 0.7;
export const FONT_SCALE_MAX = 2.0;
export const FONT_SCALE_STEP = 0.1;

type Props = {
  title: string;
  location: string;
  progress: number; // 0..1
  onPrev: () => void;
  onNext: () => void;
  onChange: () => void;
  split: SplitMode;
  onSplitToggle: () => void;
  fontScale: number;
  onFontInc: () => void;
  onFontDec: () => void;
  theme: ReaderTheme;
  onThemeToggle: () => void;
  palette: ReaderPalette;
  onPaletteToggle: () => void;
  /** Continuous reading seconds for the currently open file (owned by parent). */
  readingSeconds: number;
  status?: string;
  toolbarExtra?: ReactNode;
  annotationCount?: number;
  annotationsPanel?: ReactNode;
  hideSplitControl?: boolean;
  children: ReactNode;
};

export function ReaderShell({
  title,
  location,
  progress,
  onPrev,
  onNext,
  onChange,
  split,
  onSplitToggle,
  fontScale,
  onFontInc,
  onFontDec,
  theme,
  onThemeToggle,
  palette,
  onPaletteToggle,
  readingSeconds,
  status,
  toolbarExtra,
  annotationCount = 0,
  annotationsPanel,
  hideSplitControl = false,
  children,
}: Props) {
  const eyeStrain = readingSeconds >= 20 * 60; // ≥ 20 min → blink the timer as a gentle nudge.
  const [showAnnotations, setShowAnnotations] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);

  // Focus the shell on mount so arrow-key shortcuts work without an explicit click.
  // In split mode, both panes mount; the second mount steals focus, which is fine —
  // user can click the other pane to switch keyboard focus.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    // Ignore keystrokes targeted at form fields (none today, but safe for future inputs).
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onPrev();
    }
  };

  const dark = theme === "dark";
  const sepia = palette === "sepia";
  // Colors now come from the reader-surface palette tokens (mode × palette),
  // set on the root below; these utility names resolve against those vars.
  const border = "border-line";
  const subtle = "text-ink-soft";
  const dim = "text-ink-dim";

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`grow flex flex-col min-h-0 outline-none reader-surface ${dark ? "reader-dark" : ""} ${sepia ? "reader-sepia" : ""}`}
    >
      <div
        className={`reader-toolbar flex items-center px-5 py-3 border-b font-mono text-xs uppercase tracking-[0.25em] gap-4 shrink-0 ${border}`}
      >
        <span className="reader-toolbar-title min-w-0 truncate flex-1">{title}</span>

        <span
          className={`reader-toolbar-timer flex items-center gap-1 shrink-0 ${eyeStrain ? "animate-pulse font-bold" : subtle}`}
          title={
            eyeStrain
              ? "You've been reading for over 20 minutes — consider looking away for a moment."
              : "Continuous reading time"
          }
        >
          <Timer size={13} />
          <span className="tabular-nums tracking-normal">{formatReadingTime(readingSeconds)}</span>
        </span>

        <span className={`reader-toolbar-location min-w-0 truncate flex-1 text-center ${subtle}`}>{location}</span>

        {status && (
          <span
            className={`reader-toolbar-status max-w-[16rem] min-w-0 truncate border px-2 py-0.5 text-[0.6rem] tracking-widest ${border} ${subtle}`}
            title={status}
          >
            {status}
          </span>
        )}

        <div className="reader-toolbar-actions flex items-center justify-end gap-3 shrink-0">
          {toolbarExtra}

          {annotationsPanel && (
            <button
              onClick={() => setShowAnnotations((v) => !v)}
              className="hover:underline flex items-center gap-1"
              title={showAnnotations ? "Hide annotations" : "Show annotations"}
            >
              <BookMarked size={14} />
              {annotationCount}
            </button>
          )}

          <div
            className={`flex items-center gap-1 border px-1.5 py-0.5 ${border}`}
            title={`Font size · ${Math.round(fontScale * 100)}%`}
          >
            <button
              onClick={onFontDec}
              disabled={fontScale <= FONT_SCALE_MIN + 1e-6}
              className="hover:opacity-70 disabled:opacity-30"
              aria-label="Decrease font size"
            >
              <Minus size={12} />
            </button>
            <span className="text-[0.65rem] tabular-nums tracking-normal w-8 text-center">
              {Math.round(fontScale * 100)}%
            </span>
            <button
              onClick={onFontInc}
              disabled={fontScale >= FONT_SCALE_MAX - 1e-6}
              className="hover:opacity-70 disabled:opacity-30"
              aria-label="Increase font size"
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            onClick={onThemeToggle}
            className="hover:underline flex items-center gap-1"
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <button
            onClick={onPaletteToggle}
            className={`hover:underline flex items-center gap-1 ${sepia ? "" : subtle}`}
            title={sepia ? "Eye-care (sepia) on — switch to mono B/W" : "Switch to eye-care (sepia) palette"}
          >
            <Eye size={14} />
          </button>

          {!hideSplitControl && (
            <button
              onClick={onSplitToggle}
              className="reader-icon-command hover:underline flex items-center gap-1"
              title={split === 1 ? "Split into two panes" : "Close split"}
            >
              {split === 1 ? <Columns2 size={14} /> : <Square size={14} />}
              <span className="reader-command-label">{split === 1 ? "Split" : "Unsplit"}</span>
            </button>
          )}

          <button
            onClick={onChange}
            className="reader-icon-command hover:underline flex items-center gap-1"
            title="Change file"
          >
            <BookOpen size={14} /> <span className="reader-command-label">Change</span>
          </button>
        </div>
      </div>

      <div className="grow relative min-h-0">
        {children}
        {annotationsPanel && showAnnotations && (
          <aside className={`absolute top-0 right-0 bottom-0 w-80 border-l ${border} shadow-[-6px_0_0_rgba(0,0,0,0.08)] dark:shadow-[-6px_0_0_rgba(255,255,255,0.08)] z-30`}>
            {annotationsPanel}
          </aside>
        )}
      </div>

      <div
        className={`flex justify-between items-center px-6 py-3 border-t font-mono text-sm shrink-0 ${border}`}
      >
        <button onClick={onPrev} className="flex items-center gap-1 hover:underline p-2">
          <ChevronLeft size={16} /> Prev
        </button>
        <span className={dim}>{Math.round(progress * 100)}%</span>
        <button onClick={onNext} className="flex items-center gap-1 hover:underline p-2">
          Next <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
