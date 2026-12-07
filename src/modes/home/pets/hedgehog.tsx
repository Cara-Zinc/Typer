// hedgehog.tsx — Austen. Cozy quills, round spectacles, observant caretaker.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "hedgehog",
  name: "Austen",
  species: "Hedgehog",
  credo: "Keeps every letter tied in ribbon, and misses nothing.",
  mbtiTypes: ["ISFJ", "ESFJ"],
  aspect: 0.85,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2, 1.5);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.5 : 3.2;

    return (
      <svg viewBox="0 0 220 185" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="hedgehog-quills" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
            <path d="M0 10L5 2L10 10" fill="none" stroke={ink} strokeWidth="0.9" opacity="0.24" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="112" cy="162" rx="84" ry="7" fill={shadow} opacity="0.72" />
        {/* Spiky quill mantle */}
        <path
          d="M54 126l-9-11 10-7-6-13 12-5-2-15 14-3 3-14 14 1 8-12 13 5 11-9 10 9 13-6 7 12 14-2 3 14 14 3-2 14 12 7-6 12 10 9-9 11c-14 20-124 22-136 0Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M64 124c8-46 98-54 116-4-16 18-96 20-116 4Z"
          fill="url(#hedgehog-quills)"
          stroke={ink}
          strokeWidth="1.2"
          opacity="0.9"
        />
        {/* Soft face */}
        <path
          d="M78 88c-22 2-46 18-56 34 10 16 32 24 58 22 22-2 36-14 36-30 0-16-16-28-38-26Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
        />
        {/* Small rounded ear */}
        <path d="M84 89c-3-12 6-19 15-15 6 3 7 11 3 17" fill={wash} stroke={ink} strokeWidth="1.8" />
        {/* Tiny nose */}
        <circle cx="22" cy="122" r="4.5" fill={ink} />
        {/* Eyes + delicate reading spectacles */}
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="52" cy="112" rx="3.2" ry={eyeRy} fill={ink} />
          <ellipse cx="74" cy="112" rx="3.2" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && (
            <>
              <circle cx="53.2" cy="110.8" r="1" fill={bg} />
              <circle cx="75.2" cy="110.8" r="1" fill={bg} />
            </>
          )}
        </g>
        {/* Reading spectacles */}
        <circle cx="52" cy="112" r="8.5" fill="none" stroke={ink} strokeWidth="1.3" opacity="0.8" />
        <circle cx="74" cy="112" r="8.5" fill="none" stroke={ink} strokeWidth="1.3" opacity="0.8" />
        <line x1="60.5" y1="112" x2="65.5" y2="112" stroke={ink} strokeWidth="1.3" opacity="0.8" />
        <line x1="82.5" y1="110" x2="96" y2="104" stroke={ink} strokeWidth="1.1" opacity="0.65" />
        {/* Mood expressions */}
        {mood === "happy" && <path d="M32 130c8 5 18 4 24-2" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />}
        {mood === "hungry" && <ellipse cx="40" cy="131" rx="3.5" ry="2.5" fill={ink} />}
        {mood === "neutral" && <path d="M34 130c6 1 11 1 16-1" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />}
        {mood === "curious" && <path d="M44 99c5-4 11-4 16 0M66 99c5-4 11-4 16 0" fill="none" stroke={ink} strokeWidth="1.2" />}
        {/* Reward ribbon bow tucked behind ear */}
        {mood === "happy" && hunger > 50 && (
          <g>
            <path d="M104 82l-9-6 2 11 7-5Zm0 0 10-4-3 10-7-6Z" fill={cc} stroke={ink} strokeWidth="1.1" strokeLinejoin="round" />
            <circle cx="104" cy="82" r="2.2" fill={cc} stroke={ink} strokeWidth="0.9" />
          </g>
        )}
        {/* Paws */}
        <path d="M68 144v15M96 146v14M136 146v14M164 143v16" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
        {sleeping && <SleepMark x={182} y={40} ink={ink} />}
      </svg>
    );
  },
});
