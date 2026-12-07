// crane.tsx — Basho. Long-necked, poised, guiding muse.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "crane",
  name: "Basho",
  species: "Crane",
  credo: "Turns a quiet room into a salon.",
  mbtiTypes: ["ENFJ"],
  aspect: 1.15,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2, 1.5);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.5 : 3.2;

    return (
      <svg viewBox="0 0 180 210" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="crane-wings" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
            <line x1="0" y1="5" x2="10" y2="5" stroke={ink} strokeWidth="0.8" opacity="0.2" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="94" cy="196" rx="46" ry="5.5" fill={shadow} opacity="0.7" />
        {/* Long poised legs (one lifted slightly) */}
        <path
          d="M84 140v52m0 0-12 3m12-3 10 3M104 139l-3 24 14 10m0 0-5 5m5-5 7 3"
          fill="none"
          stroke={ink}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Tail plume */}
        <path d="M126 112c16 4 28 18 28 32-12-4-22-4-32-10Z" fill={ink} opacity="0.88" />
        <path d="M120 116c14 6 22 18 22 30-10-4-19-6-28-12Z" fill={wash} stroke={ink} strokeWidth="1.6" />
        {/* Body */}
        <path
          d="M64 114c12-18 46-22 68-2 10 10 6 28-14 34-26 8-54-2-60-16-2-6 1-11 6-16Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
        />
        {/* Folded wing */}
        <path
          d="M78 106c20-8 46-2 54 16-16 10-42 10-56-2-4-5-3-11 2-14Z"
          fill="url(#crane-wings)"
          stroke={ink}
          strokeWidth="1.5"
        />
        {/* S-curved neck */}
        <path
          d="M72 114c-10-16-12-36-2-54 6-10 12-18 10-28"
          fill="none"
          stroke={ink}
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M72 114c-10-16-12-36-2-54 6-10 12-18 10-28"
          fill="none"
          stroke={bg}
          strokeWidth="7"
          strokeLinecap="round"
        />
        {/* Head */}
        <ellipse cx="76" cy="34" rx="15" ry="11.5" fill={bg} stroke={ink} strokeWidth="2.1" />
        {/* Crown cap — red/accent reward when happy & fed */}
        <path
          d="M68 25c6-5 15-5 20 1-5 2-13 2-20-1Z"
          fill={mood === "happy" && hunger > 50 ? cc : ink}
          stroke={ink}
          strokeWidth="1"
        />
        {/* Long tapered beak */}
        {mood === "hungry" ? (
          <>
            <path d="M62 32 24 34l38 3Z" fill={ink} />
            <path d="M62 38 30 43l33-2Z" fill={wash} stroke={ink} strokeWidth="1.2" />
          </>
        ) : (
          <path d="M62 33 22 38l40 3Z" fill={ink} />
        )}
        {/* Eye */}
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="72" cy="34" rx="3" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && <circle cx="73" cy="33" r="1" fill={bg} />}
        </g>
        {mood === "curious" && <path d="M66 24c4-3 9-3 13 0" fill="none" stroke={ink} strokeWidth="1.2" />}
        {mood === "happy" && hunger > 50 && (
          <path d="M88 120c10 5 22 5 32 0" fill="none" stroke={cc} strokeWidth="1.8" strokeLinecap="round" />
        )}
        {sleeping && <SleepMark x={118} y={28} ink={ink} />}
      </svg>
    );
  },
});
