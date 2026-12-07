import { useEffect, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { ReaderShell, type ReaderPalette, type ReaderTheme, type SplitMode } from "./ReaderShell";

type Props = {
  html: string;
  fileName: string;
  formatLabel: string;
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
  readingSeconds: number;
  readerStatus?: string;
  onPageVisited?: (pageKey: string, title: string, location: string) => void;
};

export function HtmlReader({
  html,
  fileName,
  formatLabel,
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
  readerStatus,
  onPageVisited,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? el.scrollTop / max : 0);
      if (onPageVisited) {
        const pageH = Math.max(1, el.clientHeight * 0.85);
        const screenPage = Math.floor(el.scrollTop / pageH) + 1;
        const totalScreens = Math.max(1, Math.ceil(el.scrollHeight / pageH));
        onPageVisited(
          `html:${fileName}#s${screenPage}`,
          fileName,
          `${formatLabel} · p.${screenPage}/${totalScreens}`,
        );
      }
    };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [html, fileName, formatLabel, onPageVisited]);

  const pageBy = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ top: el.clientHeight * 0.9 * dir, behavior: "smooth" });
  };

  return (
    <ReaderShell
      title={fileName}
      location={formatLabel}
      progress={progress}
      onPrev={() => pageBy(-1)}
      onNext={() => pageBy(1)}
      onChange={onChange}
      split={split}
      onSplitToggle={onSplitToggle}
      fontScale={fontScale}
      onFontInc={onFontInc}
      onFontDec={onFontDec}
      theme={theme}
      onThemeToggle={onThemeToggle}
      palette={palette}
      onPaletteToggle={onPaletteToggle}
      readingSeconds={readingSeconds}
      status={readerStatus}
    >
      <div
        ref={scrollRef}
        className="absolute inset-0 px-8 py-8 overflow-y-auto"
        style={{ fontSize: `${fontScale}rem` }}
      >
        <div
          className="md-body max-w-3xl mx-auto"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
        />
      </div>
    </ReaderShell>
  );
}
