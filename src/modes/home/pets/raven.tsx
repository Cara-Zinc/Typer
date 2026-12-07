// raven.tsx — Poe. Perched, sharp-beaked, contrarian wit.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "raven",
  name: "Poe",
  species: "Raven",
  credo: "Argues with the footnote until dawn.",
  mbtiTypes: ["ENTP"],
  aspect: 1.05,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2.5, 1.8);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.6 : 4.2;

    return (
      <svg viewBox="0 0 200 210" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="raven-plumage" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <line x1="0" y1="0" x2="0" y2="9" stroke={ink} strokeWidth="1.1" opacity="0.22" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="104" cy="190" rx="58" ry="6" fill={shadow} opacity="0.7" />
        {/* Tail feathers */}
        <path d="M132 142l44 36-18 5-35-24Z" fill={wash} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M124 146l34 40-16 2-26-26Z" fill={paper} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        {/* Body */}
        <path
          d="M66 84c-8 24-4 58 24 72 28 14 57 4 64-24 6-24-10-50-36-62-18-8-42-8-52 14Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
        />
        {/* Wing */}
        <path
          d="M84 94c26-6 58 10 66 40-22 14-54 12-70-8-7-10-6-26 4-32Z"
          fill="url(#raven-plumage)"
          stroke={ink}
          strokeWidth="1.8"
        />
        <path d="M98 110c18 4 34 14 44 26M92 122c16 4 30 11 39 20" fill="none" stroke={ink} strokeWidth="1.1" opacity="0.45" />
        {/* Ruffed throat feathers */}
        <path d="M62 84l-6 8 9 3-4 8 10 2" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* Head */}
        <path
          d="M58 68c2-22 20-36 40-34 19 2 32 16 30 35-2 15-12 24-28 26-22 2-44-7-42-27Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
        />
        {/* Crown tuft */}
        <path d="M84 36c4-9 11-12 18-10-5 4-7 7-7 11" fill={wash} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
        {/* Sharp beak */}
        {mood === "hungry" ? (
          <>
            <path d="M60 58 24 64l34 4Z" fill={ink} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M58 72 30 78l30 1Z" fill={wash} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <path d="M60 60 22 69l38 8Z" fill={ink} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M26 69l33 1" stroke={bg} strokeWidth="1" opacity="0.7" />
          </>
        )}
        {/* Eyes (3/4 view) */}
        <circle cx="77" cy="60" r="9.5" fill={wash} stroke={ink} strokeWidth="1.3" opacity="0.55" />
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="77" cy="60" rx="4.2" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && <circle cx="78.8" cy="58.2" r="1.3" fill={bg} />}
        </g>
        {mood === "curious" && (
          <path d="M68 47c6-4 13-4 19 0" fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
        )}
        {mood === "happy" && (
          <path d="M68 72c5 3 11 3 16 0" fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
        )}
        {/* Reward flourish — tiny literary monocle cord / quill glint */}
        {mood === "happy" && hunger > 50 && (
          <>
            <circle cx="77" cy="60" r="11" fill="none" stroke={cc} strokeWidth="1.6" />
            <path d="M87 65c8 9 10 22 4 36" fill="none" stroke={cc} strokeWidth="1.3" strokeDasharray="3 2" />
          </>
        )}
        {/* Legs & talons */}
        <path
          d="M92 157v26m0 0-12 4m12-4 2 6m-2-6 10 4M116 156v27m0 0-10 4m10-4 2 6m-2-6 11 4"
          fill="none"
          stroke={ink}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {sleeping && <SleepMark x={136} y={34} ink={ink} />}
      </svg>
    );
  },
});
