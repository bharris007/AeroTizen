import type { CountdownSnapshot } from "../christmasCountdown";

import styles from "./ThemedCountdownScene.module.css";

export const CountdownMotif = ({ eventId }: { eventId: CountdownSnapshot["eventId"] }) => {
  if (eventId === "newYearsEve") {
    return (
      <svg class={styles.motif} viewBox="0 0 420 420" aria-hidden="true">
        <circle cx="210" cy="210" r="148" fill="none" stroke="#f0d48a" stroke-width="8" opacity="0.85" />
        <circle cx="210" cy="210" r="10" fill="#f0d48a" />
        <path d="M210 210 L210 108" stroke="#fff6dc" stroke-width="8" stroke-linecap="round" />
        <path d="M210 210 L210 86" stroke="#f0d48a" stroke-width="6" stroke-linecap="round" />
        <circle cx="78" cy="86" r="5" fill="#f0d48a" />
        <circle cx="338" cy="74" r="4" fill="#fff6dc" />
        <circle cx="360" cy="168" r="3" fill="#f0d48a" />
      </svg>
    );
  }
  if (eventId === "springBreak") {
    return (
      <svg class={styles.motif} viewBox="0 0 520 280" aria-hidden="true">
        <circle cx="390" cy="78" r="46" fill="#ffe08a" />
        <path d="M0 168 Q80 132 160 168 T320 168 T520 160 V280 H0 Z" fill="#1aa3a8" opacity="0.9" />
        <path d="M0 198 Q90 168 180 198 T360 196 T520 190 V280 H0 Z" fill="#0e7c86" />
      </svg>
    );
  }
  if (eventId === "endOfSchoolYear") {
    return (
      <svg class={styles.motif} viewBox="0 0 520 280" aria-hidden="true">
        <circle cx="400" cy="72" r="42" fill="#ffe7a3" />
        <path d="M0 190 L120 128 L210 176 L320 110 L520 188 V280 H0 Z" fill="#d7a24a" opacity="0.55" />
        <path d="M0 220 L160 168 L280 214 L420 160 L520 214 V280 H0 Z" fill="#c4842e" opacity="0.7" />
      </svg>
    );
  }
  if (eventId === "cabinInTheWoods") {
    return (
      <svg class={styles.motif} viewBox="0 0 520 300" aria-hidden="true">
        <path d="M70 250 L120 150 L170 250 Z" fill="#163526" />
        <path d="M150 250 L220 118 L290 250 Z" fill="#1d4630" />
        <path d="M300 250 L360 140 L420 250 Z" fill="#163526" />
        <path d="M214 250 V188 H306 V250 Z" fill="#8a5a2b" />
        <path d="M198 188 L260 142 L322 188 Z" fill="#c9843a" />
        <rect x="248" y="206" width="24" height="44" fill="#3b2414" />
      </svg>
    );
  }
  return (
    <svg class={styles.motif} viewBox="0 0 420 280" aria-hidden="true">
      <polygon points="86,48 96,78 128,78 102,96 112,126 86,108 60,126 70,96 44,78 76,78" fill="#f0d48a" />
      <polygon points="210,28 218,52 244,52 223,66 231,90 210,76 189,90 197,66 176,52 202,52" fill="#f4efe2" />
      <polygon points="330,62 338,84 362,84 343,97 350,120 330,106 310,120 317,97 298,84 322,84" fill="#e24b4b" />
      <path d="M0 210 H420" stroke="#f0d48a" stroke-width="3" opacity="0.45" />
    </svg>
  );
};
