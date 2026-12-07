// otter.tsx — Twain. Playful river otter cradling a favorite pebble.

import { registerPet } from "./registry";
import { petPalette, pupil, rewardTone, SleepMark } from "./helpers";

registerPet({
  id: "otter",
  name: "Twain",
  species: "Otter",
  credo: "Learns the river by drifting down it.",
  mbtiTypes: ["ISTP", "ESTP"],
  aspect: 1.05,
  render: (state) => {
    const { mood, blink, gaze, hunger, dark, accent, tone = "mono" } = state;
    const { ink, bg, paper, wash, shadow } = petPalette({ dark, accent, tone });
    const cc = rewardTone(state);
    const p = pupil(gaze, 2.5, 2);
    const sleeping = mood === "sleep";
    const eyeRy = blink || sleeping ? 0.5 : 3.6;

    return (
      <svg viewBox="0 0 200 210" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="otter-ripples" width="14" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 5c3.5-2.5 7 2.5 14 0" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.18" />
          </pattern>
        </defs>
        {/* Ground shadow */}
        <ellipse cx="102" cy="190" rx="64" ry="6.5" fill={shadow} opacity="0.72" />
        {/* Thick swimming tail sweeping right */}
        <path
          d="M126 154c28 0 50-10 54-24-12 4-28 4-44-2"
          fill={wash}
          stroke={ink}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Upright otter body */}
        <path
          d="M64 88c-14 26-16 66 2 84 14 14 54 14 68 0 16-18 14-58 0-84-10-16-60-16-70 0Z"
          fill={paper}
          stroke={ink}
          strokeWidth="2.2"
        />
        {/* Pale belly patch with water ripple texture */}
        <ellipse cx="100" cy="134" rx="26" ry="34" fill="url(#otter-ripples)" stroke={ink} strokeWidth="1.2" opacity="0.9" />
        {/* Rounded head */}
        <ellipse cx="100" cy="64" rx="34" ry="27" fill={bg} stroke={ink} strokeWidth="2.2" />
        {/* Little rounded ears */}
        <circle cx="69" cy="48" r="8" fill={wash} stroke={ink} strokeWidth="2" />
        <circle cx="131" cy="48" r="8" fill={wash} stroke={ink} strokeWidth="2" />
        {/* Muzzle pad */}
        <ellipse cx="100" cy="72" rx="16" ry="11" fill={paper} stroke={ink} strokeWidth="1.4" />
        <path d="M95 66h10l-5 6Z" fill={ink} />
        {/* Whiskers */}
        <path
          d="M64 70l20 2M62 77l22-1M116 72l20-2M116 76l22 1"
          stroke={ink}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Eyes */}
        <g transform={`translate(${p.x},${p.y})`}>
          <ellipse cx="83" cy="58" rx="3.6" ry={eyeRy} fill={ink} />
          <ellipse cx="117" cy="58" rx="3.6" ry={eyeRy} fill={ink} />
          {!blink && !sleeping && (
            <>
              <circle cx="84.3" cy="56.7" r="1.1" fill={bg} />
              <circle cx="118.3" cy="56.7" r="1.1" fill={bg} />
            </>
          )}
        </g>
        {/* Mood mouths */}
        {mood === "happy" && <path d="M91 77c4 4 14 4 18 0" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />}
        {mood === "hungry" && <ellipse cx="100" cy="78" rx="4" ry="2.8" fill={ink} />}
        {mood === "neutral" && <path d="M95 77h10" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />}
        {mood === "curious" && <path d="M77 48c4-3 9-3 13 0M110 48c4-3 9-3 13 0" fill="none" stroke={ink} strokeWidth="1.3" />}
        {/* Paws cradling favorite pebble (glows accent when happy & fed) */}
        <ellipse
          cx="100"
          cy="118"
          rx="12"
          ry="8.5"
          fill={mood === "happy" && hunger > 50 ? cc : wash}
          stroke={ink}
          strokeWidth="1.8"
        />
        <path d="M94 115c3-2 7-2 10 0" fill="none" stroke={bg} strokeWidth="1.2" opacity="0.7" />
        <path
          d="M70 108c6 10 14 14 22 12M130 108c-6 10-14 14-22 12"
          fill="none"
          stroke={ink}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Feet */}
        <ellipse cx="78" cy="184" rx="12" ry="5" fill={wash} stroke={ink} strokeWidth="2" />
        <ellipse cx="122" cy="184" rx="12" ry="5" fill={wash} stroke={ink} strokeWidth="2" />
        {sleeping && <SleepMark x={144} y={32} ink={ink} />}
      </svg>
    );
  },
});
