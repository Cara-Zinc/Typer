// rabbit.tsx — Carroll. Tall expressive ears and a pocket watch.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "rabbit",
  name: "Carroll",
  species: "Rabbit",
  credo: "Always five minutes late to the next great chapter.",
  mbtiTypes: ["ISFP", "ESFP"],
  aspect: 1.15,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2.5, 2);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.5 : 4;

    return (
      <svg viewBox="0 0 180 210" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="rabbit-coat" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
            <line x1="0" y1="0" x2="0" y2="10" stroke={ink} strokeWidth="0.7" opacity="0.14" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="90" cy="194" rx="54" ry="6" fill={shadow} opacity="0.72" />
        {/* Fluffy tail tuft */}
        <circle cx="136" cy="164" r="13" fill={bg} stroke={ink} strokeWidth="2" />
        {/* Tall ears (left upright, right slightly canted for charm) */}
        <path
          d="M72 68c-10-28-10-54 2-58 10-3 18 22 14 56Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M75 60c-5-20-4-38 2-41 4 3 5 20 3 41" fill={wash} opacity="0.65" />
        <path
          d="M98 68c6-28 20-52 30-46 9 6 2 32-16 52Z"
          fill={bg}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M103 62c6-18 14-34 20-31 2 6-4 20-13 33" fill={wash} opacity="0.65" />
        {/* Rounded sitting body */}
        <path
          d="M54 120c-8 26-2 56 14 66h46c18-10 24-38 14-64-10-20-62-22-74-2Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
        />
        <path d="M62 124c16-8 42-8 56 0 4 22-4 44-16 52H78c-12-8-20-30-16-52Z" fill="url(#rabbit-coat)" opacity="0.9" />
        {/* Head */}
        <ellipse cx="88" cy="92" rx="32" ry="27" fill={bg} stroke={ink} strokeWidth="2.2" />
        {/* Eyes */}
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="74" cy="88" rx="3.8" ry={eyeRy} fill={ink} />
          <ellipse cx="102" cy="88" rx="3.8" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && (
            <>
              <circle cx="75.4" cy="86.5" r="1.2" fill={bg} />
              <circle cx="103.4" cy="86.5" r="1.2" fill={bg} />
            </>
          )}
        </g>
        {/* Twitchy nose & whiskers */}
        <path d="M84 97h8l-4 5Z" fill={ink} />
        <path
          d="M52 96l18 3M50 103l19-1M106 99l18-3M107 102l19 1"
          stroke={ink}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Mood mouths */}
        {mood === "happy" && <path d="M80 105c4 4 12 4 16 0" fill="none" stroke={ink} strokeWidth="1.7" strokeLinecap="round" />}
        {mood === "hungry" && <circle cx="88" cy="107" r="3" fill={ink} />}
        {mood === "neutral" && <path d="M88 102v4m-5 1c2 2 8 2 10 0" fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />}
        {mood === "curious" && <path d="M68 77c4-3 9-3 13 0M95 77c4-3 9-3 13 0" fill="none" stroke={ink} strokeWidth="1.3" />}
        {/* Pocket watch on a fine chain */}
        <path
          d="M66 130c10 8 22 10 34 6"
          fill="none"
          stroke={mood === "happy" && hunger > 50 ? cc : ink}
          strokeWidth="1.2"
          strokeDasharray="2.5 2"
        />
        <circle
          cx="104"
          cy="144"
          r="9"
          fill={bg}
          stroke={mood === "happy" && hunger > 50 ? cc : ink}
          strokeWidth="1.8"
        />
        <path
          d="M104 144v-5m0 5 4 2"
          stroke={mood === "happy" && hunger > 50 ? cc : ink}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Paws & feet */}
        <path d="M72 136c4 6 8 8 12 6M104 134c-4 6-8 8-12 6" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="70" cy="188" rx="14" ry="5.5" fill={bg} stroke={ink} strokeWidth="2" />
        <ellipse cx="108" cy="188" rx="14" ry="5.5" fill={bg} stroke={ink} strokeWidth="2" />
        {sleeping && <SleepMark x={136} y={36} ink={ink} />}
      </svg>
    );
  },
});
