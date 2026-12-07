// Onboarding.tsx — 12-question MBTI companion quiz (3 per axis, zero ties)
// + full companion roster preview.
//
// Shown on first run (no pet.json yet) or when the user chooses to retake the
// MBTI quiz from Home. On Adopt, PetContext.adopt() writes pet.json and hands
// control back to the Study view.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Grid2x2, RotateCcw, X } from "lucide-react";
import { usePet } from "../../state/PetContext";
import { allPetKinds, petForMBTI } from "./pets";
import { PetSprite } from "../../components/PetSprite";
import type { MBTIType, PetKind } from "./pets";

type Letter = "E" | "I" | "S" | "N" | "T" | "F" | "J" | "P";

type AxisMeta = {
  id: "EI" | "SN" | "TF" | "JP";
  label: string;
  poles: [Letter, Letter];
};

const AXES: readonly AxisMeta[] = [
  { id: "EI", label: "Energy",     poles: ["I", "E"] },
  { id: "SN", label: "Perception", poles: ["N", "S"] },
  { id: "TF", label: "Judgment",   poles: ["T", "F"] },
  { id: "JP", label: "Rhythm",     poles: ["J", "P"] },
];

type Question = {
  axis: AxisMeta["id"];
  axisLabel: string;
  a: { text: string; l: Letter };
  b: { text: string; l: Letter };
};

// 3 questions per axis (12 total) so no axis can ever tie.
// A/B polarity alternates across rounds to prevent left/right click bias.
const QUESTIONS: readonly Question[] = [
  // Round 1 — A = I, S, T, J
  {
    axis: "EI",
    axisLabel: "Energy",
    a: { text: "A long stretch of writing in a quiet room", l: "I" },
    b: { text: "A long evening reading aloud with friends", l: "E" },
  },
  {
    axis: "SN",
    axisLabel: "Perception",
    a: { text: "Books that build worlds from concrete detail", l: "S" },
    b: { text: "Books that build worlds from a single wild idea", l: "N" },
  },
  {
    axis: "TF",
    axisLabel: "Judgment",
    a: { text: "A character's choice should follow from logic", l: "T" },
    b: { text: "A character's choice should follow from feeling", l: "F" },
  },
  {
    axis: "JP",
    axisLabel: "Rhythm",
    a: { text: "Outline the chapters before you draft", l: "J" },
    b: { text: "Discover the shape while writing", l: "P" },
  },
  // Round 2 — A = E, N, F, P
  {
    axis: "EI",
    axisLabel: "Energy",
    a: { text: "Talking ideas through sparks my sharpest lines", l: "E" },
    b: { text: "Sitting alone with the page recharges me", l: "I" },
  },
  {
    axis: "SN",
    axisLabel: "Perception",
    a: { text: "I prefer aphorisms, symbols, and open metaphors", l: "N" },
    b: { text: "I prefer footnotes, maps, and careful citations", l: "S" },
  },
  {
    axis: "TF",
    axisLabel: "Judgment",
    a: { text: "Warm encouragement sustains the writer", l: "F" },
    b: { text: "Sharp critique makes the chapter stronger", l: "T" },
  },
  {
    axis: "JP",
    axisLabel: "Rhythm",
    a: { text: "Seven open notebooks, all freshly begun", l: "P" },
    b: { text: "One finished chapter, neatly set down and closed", l: "J" },
  },
  // Round 3 — A = I, N, T, P
  {
    axis: "EI",
    axisLabel: "Energy",
    a: { text: "A tucked-away corner booth at a bookshop", l: "I" },
    b: { text: "A lively table in the center of the café", l: "E" },
  },
  {
    axis: "SN",
    axisLabel: "Perception",
    a: { text: "Notice the hidden pattern beneath the plot", l: "N" },
    b: { text: "Notice the exact weather and texture on the page", l: "S" },
  },
  {
    axis: "TF",
    axisLabel: "Judgment",
    a: { text: "Admire a book for its architecture and precision", l: "T" },
    b: { text: "Admire a book for how deeply it moves you", l: "F" },
  },
  {
    axis: "JP",
    axisLabel: "Rhythm",
    a: { text: "Follow sudden bursts of late-night inspiration", l: "P" },
    b: { text: "Keep a steady daily writing ritual", l: "J" },
  },
];

type ScoreBreakdown = {
  type: MBTIType;
  tally: Record<Letter, number>;
};

function scoreAnswers(answers: ReadonlyArray<Letter | null>): ScoreBreakdown {
  const tally: Record<Letter, number> = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  for (const l of answers) if (l) tally[l]++;
  const pick = (a: Letter, b: Letter): Letter => (tally[a] >= tally[b] ? a : b);
  const type = (pick("E", "I") + pick("S", "N") + pick("T", "F") + pick("J", "P")) as MBTIType;
  return { type, tally };
}

type Props = {
  dark: boolean;
  isActive?: boolean;
  /** Shown when re-matching from Home so the user can return to their Study. */
  onCancel?: () => void;
  /** Called right after adopting a companion. */
  onComplete?: () => void;
};

export function Onboarding({ dark, isActive = true, onCancel, onComplete }: Props) {
  const { adopt } = usePet();
  const kinds = useMemo(() => allPetKinds(), []);
  const [idx, setIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<(Letter | null)[]>(() => Array(QUESTIONS.length).fill(null));
  const [browseRoster, setBrowseRoster] = useState<boolean>(false);
  const [overrideKindId, setOverrideKindId] = useState<string | null>(null);
  const [customName, setCustomName] = useState<string>("");
  const [adopting, setAdopting] = useState<boolean>(false);

  const done = idx >= QUESTIONS.length;
  const breakdown = useMemo<ScoreBreakdown | null>(() => (done ? scoreAnswers(answers) : null), [done, answers]);
  const matchedPet = useMemo<PetKind | null>(
    () => (breakdown ? petForMBTI(breakdown.type) ?? null : null),
    [breakdown],
  );
  const selectedPet = useMemo<PetKind | null>(() => {
    if (overrideKindId) {
      return kinds.find((k) => k.id === overrideKindId) ?? matchedPet;
    }
    return matchedPet;
  }, [overrideKindId, kinds, matchedPet]);

  // Sync default name when selected pet changes
  useEffect(() => {
    if (selectedPet) setCustomName(selectedPet.name);
  }, [selectedPet?.id]);

  const choose = useCallback(
    (l: Letter) => {
      setAnswers((prev) => {
        const next = prev.slice();
        next[idx] = l;
        return next;
      });
      setOverrideKindId(null);
      setIdx((prev) => prev + 1);
    },
    [idx],
  );

  const goBack = useCallback(() => {
    setIdx((prev) => Math.max(0, prev - 1));
  }, []);

  const retake = useCallback(() => {
    setIdx(0);
    setAnswers(Array(QUESTIONS.length).fill(null));
    setOverrideKindId(null);
    setBrowseRoster(false);
  }, []);

  // Keyboard shortcuts while taking the quiz (A/Left, B/Right, Backspace)
  useEffect(() => {
    if (!isActive || done || browseRoster) return;
    const q = QUESTIONS[idx];
    if (!q) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.toLowerCase();
      if (key === "a" || e.key === "ArrowLeft") {
        e.preventDefault();
        choose(q.a.l);
      } else if (key === "b" || e.key === "ArrowRight") {
        e.preventDefault();
        choose(q.b.l);
      } else if (e.key === "Backspace" && idx > 0) {
        e.preventDefault();
        goBack();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isActive, done, browseRoster, idx, choose, goBack]);

  async function handleAdopt(pet: PetKind) {
    if (adopting) return;
    setAdopting(true);
    try {
      const trimmed = customName.trim() || pet.name;
      const assignedMbti =
        overrideKindId && matchedPet?.id !== pet.id
          ? pet.mbtiTypes[0]
          : breakdown?.type ?? pet.mbtiTypes[0];
      await adopt(pet.id, trimmed, assignedMbti);
      onComplete?.();
    } finally {
      setAdopting(false);
    }
  }

  return (
    <div className="grow flex flex-col bg-white dark:bg-black text-black dark:text-white overflow-y-auto">
      {/* Subtle top strip for navigation / roster toggle */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-black dark:border-white shrink-0 font-mono uppercase tracking-widest text-[10px]">
        <div className="flex items-center gap-3">
          <span className="opacity-65">◇ Companion · MBTI Matching</span>
          <span className="opacity-35 hidden sm:inline">· {kinds.length} species</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBrowseRoster((v) => !v)}
            className={[
              "border border-black dark:border-white px-2.5 py-1 flex items-center gap-1.5 transition-colors whitespace-nowrap",
              browseRoster
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black",
            ].join(" ")}
          >
            <Grid2x2 size={11} />
            <span>{browseRoster ? (done ? "Back to Match" : "Back to Quiz") : `All ${kinds.length} Companions`}</span>
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="border border-black dark:border-white px-2.5 py-1 flex items-center gap-1 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap"
            >
              <X size={11} />
              <span>Return</span>
            </button>
          )}
        </div>
      </div>

      {/* Main body */}
      <div className="grow flex items-center justify-center p-6 sm:p-8">
        {browseRoster ? (
          <RosterGallery
            kinds={kinds}
            dark={dark}
            matchedKindId={matchedPet?.id ?? null}
            selectedKindId={selectedPet?.id ?? null}
            onSelect={(kind) => {
              setOverrideKindId(kind.id);
              setBrowseRoster(false);
              if (!done) setIdx(QUESTIONS.length);
            }}
          />
        ) : !done ? (
          <div className="w-[740px] max-w-full">
            <QuizStep
              idx={idx}
              q={QUESTIONS[idx]}
              previousChoice={answers[idx]}
              onChoose={choose}
              onBack={idx > 0 ? goBack : undefined}
            />
          </div>
        ) : (
          selectedPet && (
            <div className="w-[780px] max-w-full">
              <Result
                pet={selectedPet}
                matchedPet={matchedPet}
                breakdown={breakdown}
                isOverride={!!overrideKindId && matchedPet?.id !== selectedPet.id}
                customName={customName}
                setCustomName={setCustomName}
                dark={dark}
                totalKinds={kinds.length}
                adopting={adopting}
                onRetake={retake}
                onBrowseRoster={() => setBrowseRoster(true)}
                onRestoreMatch={
                  overrideKindId && matchedPet
                    ? () => setOverrideKindId(null)
                    : undefined
                }
                onAdopt={() => void handleAdopt(selectedPet)}
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}

function QuizStep({
  idx,
  q,
  previousChoice,
  onChoose,
  onBack,
}: {
  idx: number;
  q: Question;
  previousChoice: Letter | null;
  onChoose: (l: Letter) => void;
  onBack?: () => void;
}) {
  return (
    <>
      <div className="flex justify-between items-center font-mono uppercase tracking-widest text-[10px] opacity-60 mb-3">
        <span>Axis · {q.axisLabel}</span>
        <span className="tabular-nums">
          {idx + 1} / {QUESTIONS.length}
        </span>
      </div>
      <div className="border border-black dark:border-white h-1.5 mb-8 relative">
        <div
          className="absolute inset-y-0 left-0 bg-black dark:bg-white transition-[width] duration-300"
          style={{ width: `${(idx / QUESTIONS.length) * 100}%` }}
        />
      </div>
      <div className="font-serif italic text-base opacity-65 mb-5 text-center">
        Which feels more like you?
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {([q.a, q.b] as const).map((opt, i) => {
          const picked = previousChoice === opt.l;
          return (
            <button
              key={opt.l}
              type="button"
              onClick={() => onChoose(opt.l)}
              className={[
                "border border-black dark:border-white p-6 font-serif text-lg leading-snug text-left min-h-[148px] flex flex-col justify-between transition-colors",
                "shadow-[4px_4px_0_0_rgba(0,0,0,1)] dark:shadow-[4px_4px_0_0_rgba(255,255,255,1)]",
                picked
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black",
              ].join(" ")}
            >
              <span className="text-pretty">{opt.text}</span>
              <span className="font-mono uppercase tracking-widest text-[10px] opacity-55 mt-4 flex justify-between">
                <span>{i === 0 ? "A ←" : "B →"}</span>
                {picked && <span>selected</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between mt-6 font-mono uppercase tracking-widest text-[10px]">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 opacity-65 hover:opacity-100 transition-opacity py-1"
          >
            <ArrowLeft size={12} />
            <span>Previous</span>
          </button>
        ) : (
          <span className="opacity-35">Keys: A / B · Backspace</span>
        )}
        <span className="opacity-45 hidden sm:inline">3 questions per axis · no ties</span>
      </div>
    </>
  );
}

function Result({
  pet,
  matchedPet,
  breakdown,
  isOverride,
  customName,
  setCustomName,
  dark,
  totalKinds,
  adopting,
  onRetake,
  onBrowseRoster,
  onRestoreMatch,
  onAdopt,
}: {
  pet: PetKind;
  matchedPet: PetKind | null;
  breakdown: ScoreBreakdown | null;
  isOverride: boolean;
  customName: string;
  setCustomName: (v: string) => void;
  dark: boolean;
  totalKinds: number;
  adopting: boolean;
  onRetake: () => void;
  onBrowseRoster: () => void;
  onRestoreMatch?: () => void;
  onAdopt: () => void;
}) {
  const displayType = isOverride ? pet.mbtiTypes.join(" / ") : breakdown?.type ?? pet.mbtiTypes.join(" / ");

  return (
    <div className="border border-black dark:border-white p-7 sm:p-9 grid grid-cols-1 md:grid-cols-2 gap-8 items-center shadow-[6px_6px_0_0_rgba(0,0,0,1)] dark:shadow-[6px_6px_0_0_rgba(255,255,255,1)]">
      {/* Left column: companion portrait + MBTI axis breakdown */}
      <div className="flex flex-col items-center gap-4">
        <PetSprite kindId={pet.id} mood="happy" hunger={80} dark={dark} size={210} follow />
        <div className="text-center">
          <div className="font-mono font-bold uppercase tracking-[0.28em] text-sm">
            {displayType}
          </div>
          {!isOverride && breakdown && (
            <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-widest opacity-65 tabular-nums">
              {AXES.map((axis) => {
                const [left, right] = axis.poles;
                const lCount = breakdown.tally[left];
                const rCount = breakdown.tally[right];
                const winner = lCount >= rCount ? left : right;
                return (
                  <div key={axis.id} className="flex items-center justify-between gap-2 border-b border-black/15 dark:border-white/15 pb-0.5">
                    <span className={winner === left ? "font-bold opacity-100" : "opacity-45"}>
                      {left} {lCount}
                    </span>
                    <span className="opacity-30">·</span>
                    <span className={winner === right ? "font-bold opacity-100" : "opacity-45"}>
                      {rCount} {right}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right column: companion bio, name input, actions */}
      <div>
        <div className="font-mono uppercase tracking-widest text-[10px] opacity-55 mb-2">
          {isOverride ? "Selected from roster" : "Matched to your reading temperament"}
        </div>
        <div className="font-serif font-bold text-4xl sm:text-5xl leading-none tracking-tight">
          {pet.name}
        </div>
        <div className="font-serif italic text-base opacity-70 mt-1">
          The {pet.species} · {pet.mbtiTypes.join(" / ")}
        </div>
        <div className="font-serif text-base mt-4 leading-relaxed text-pretty">
          “{pet.credo}”
        </div>

        {/* Optional rename */}
        <label className="block mt-5">
          <span className="block font-mono uppercase tracking-widest text-[10px] opacity-55 mb-1.5">
            Companion Name
          </span>
          <input
            type="text"
            value={customName}
            maxLength={24}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={pet.name}
            className="w-full border border-black dark:border-white bg-transparent px-3 py-1.5 font-serif text-base focus:outline-none focus:bg-black/5 dark:focus:bg-white/10"
          />
        </label>

        {isOverride && matchedPet && onRestoreMatch && (
          <button
            type="button"
            onClick={onRestoreMatch}
            className="mt-2 font-mono uppercase tracking-widest text-[10px] opacity-60 hover:opacity-100 underline underline-offset-4"
          >
            Back to your {breakdown?.type} match ({matchedPet.name})
          </button>
        )}

        <div className="flex flex-wrap gap-2.5 mt-6">
          <button
            type="button"
            disabled={adopting}
            onClick={onAdopt}
            className="border border-black dark:border-white bg-black text-white dark:bg-white dark:text-black font-mono uppercase tracking-widest text-[11px] px-4 py-2.5 font-bold hover:opacity-85 transition-opacity disabled:opacity-40 whitespace-nowrap"
          >
            {adopting ? "Adopting…" : `Adopt ${customName.trim() || pet.name} →`}
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="border border-black dark:border-white font-mono uppercase tracking-widest text-[11px] px-3.5 py-2.5 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw size={12} />
            <span>Retake</span>
          </button>
          <button
            type="button"
            onClick={onBrowseRoster}
            className="border border-black dark:border-white font-mono uppercase tracking-widest text-[11px] px-3.5 py-2.5 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap"
          >
            All {totalKinds}
          </button>
        </div>
      </div>
    </div>
  );
}

function RosterGallery({
  kinds,
  dark,
  matchedKindId,
  selectedKindId,
  onSelect,
}: {
  kinds: PetKind[];
  dark: boolean;
  matchedKindId: string | null;
  selectedKindId: string | null;
  onSelect: (kind: PetKind) => void;
}) {
  return (
    <div className="w-full max-w-5xl">
      <div className="flex items-baseline justify-between mb-5 border-b border-black dark:border-white pb-2.5">
        <div>
          <h2 className="font-serif text-2xl font-bold leading-tight">Literary Companions</h2>
          <p className="font-serif italic text-sm opacity-65 mt-0.5">
            {kinds.length} distinct companions mapped across all 16 MBTI types. Click any companion to preview or adopt.
          </p>
        </div>
        <span className="font-mono uppercase tracking-widest text-[10px] opacity-55 tabular-nums shrink-0">
          16 / 16 MBTI
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
        {kinds.map((k) => {
          const isMatched = matchedKindId === k.id;
          const isSelected = selectedKindId === k.id;
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => onSelect(k)}
              className={[
                "border border-black dark:border-white p-3.5 text-left flex flex-col justify-between gap-2.5 transition-colors group",
                isSelected
                  ? "bg-black/5 dark:bg-white/10 shadow-[4px_4px_0_0_rgba(0,0,0,1)] dark:shadow-[4px_4px_0_0_rgba(255,255,255,1)]"
                  : "hover:shadow-[4px_4px_0_0_rgba(0,0,0,1)] dark:hover:shadow-[4px_4px_0_0_rgba(255,255,255,1)]",
              ].join(" ")}
            >
              <div className="flex items-center justify-between font-mono uppercase tracking-widest text-[9px] opacity-65">
                <span className="font-bold">{k.mbtiTypes.join(" · ")}</span>
                {isMatched && <span className="underline">match</span>}
              </div>
              <div className="h-[104px] flex items-center justify-center">
                <PetSprite kindId={k.id} mood="happy" hunger={80} dark={dark} size={88} follow={false} />
              </div>
              <div>
                <div className="font-serif font-bold text-base leading-tight">
                  {k.name} <span className="font-normal italic text-xs opacity-65">· {k.species}</span>
                </div>
                <div className="font-serif text-[11px] italic opacity-65 line-clamp-2 mt-1 leading-snug">
                  “{k.credo}”
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
