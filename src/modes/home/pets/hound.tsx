// hound.tsx — Woolf. Poised literary sighthound.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "hound",
  name: "Woolf",
  species: "Hound",
  credo: "Every chapter holds its line and keeps its pace.",
  mbtiTypes: ["ESTJ"],
  aspect: 1.0,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2.5, 1.5);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.5 : 3.4;

    return (
      <svg viewBox="0 0 210 210" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="hound-coat" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="0.8" fill={ink} opacity="0.16" />
            <circle cx="8" cy="7" r="0.7" fill={ink} opacity="0.14" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="108" cy="190" rx="68" ry="6.5" fill={shadow} opacity="0.72" />
        {/* Whip tail curled gracefully */}
        <path
          d="M150 158c24 0 36-18 28-36-5-11-16-8-14 2"
          fill="none"
          stroke={ink}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Seated slender body */}
        <path
          d="M72 96c2-12 24-14 36 0 18 22 40 44 42 74 0 12-14 16-36 16H74c-12 0-16-14-12-34 4-20 8-42 10-56Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M84 108c16 14 34 32 42 54-14 10-36 10-52 0 2-20 6-38 10-54Z"
          fill="url(#hound-coat)"
          opacity="0.95"
        />
        {/* Folded hind haunch */}
        <path d="M116 142c16 4 28 18 26 34-12 6-26 4-34-6" fill={wash} stroke={ink} strokeWidth="1.8" opacity="0.8" />
        {/* Front legs */}
        <path
          d="M78 134v52m0 0h-10M98 134v52m0 0h-10"
          fill="none"
          stroke={ink}
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <path
          d="M68 94c12 7 28 7 40 0"
          fill="none"
          stroke={mood === "happy" && hunger > 50 ? cc : ink}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {mood === "happy" && hunger > 50 && (
          <circle cx="88" cy="105" r="4.5" fill={cc} stroke={ink} strokeWidth="1.1" />
        )}
        {/* Long neck + aristocratic head */}
        <path
          d="M72 94 74 52c2-16 14-24 28-22 14 2 22 14 18 30l-12 34Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Long tapered snout */}
        <path
          d="M76 46 32 58c-4 2-4 10 2 12l44 4Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="61" r="4" fill={ink} />
        {/* Folded velvet ears */}
        <path d="M104 34c16 2 24 16 18 34-8-6-14-14-18-34Z" fill={wash} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M84 32c-4-10 4-14 10-8" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        {/* Eyes */}
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="78" cy="52" rx="3.4" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && <circle cx="79.2" cy="50.8" r="1.1" fill={bg} />}
        </g>
        {/* Mood mouths */}
        {mood === "happy" && <path d="M40 69c9 4 19 3 26-2" fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="round" />}
        {mood === "hungry" && <ellipse cx="48" cy="70" rx="4" ry="2.5" fill={ink} />}
        {mood === "neutral" && <line x1="42" y1="69" x2="58" y2="69" stroke={ink} strokeWidth="1.5" />}
        {mood === "curious" && <path d="M72 42c5-4 11-4 16 0" fill="none" stroke={ink} strokeWidth="1.3" />}
        {sleeping && <SleepMark x={136} y={32} ink={ink} />}
      </svg>
    );
  },
});
