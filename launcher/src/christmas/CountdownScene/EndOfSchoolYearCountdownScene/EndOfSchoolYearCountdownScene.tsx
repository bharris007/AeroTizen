import type { Translate } from "../../../shared/i18n/createTranslations";
import { Bokeh, type BokehLight } from "../../Bokeh/Bokeh";
import type { CountdownSnapshot } from "../../christmasCountdown";
import motion from "../../sceneMotion.module.css";
import { createSceneRandom } from "../../sceneRandom";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";

import styles from "./EndOfSchoolYearCountdownScene.module.css";
import { PartyBalloon } from "./PartyBalloon";

const BALLOONS = [
  { key: "bl1", left: "8%", top: "18%", color: "#e24b4b", delay: "0s" },
  { key: "bl2", left: "18%", top: "28%", color: "#f0c04a", delay: "-1.4s" },
  { key: "bl3", left: "78%", top: "16%", color: "#4aa0e2", delay: "-2.2s" },
  { key: "bl4", left: "88%", top: "30%", color: "#6ecf6a", delay: "-0.8s" },
  { key: "bl5", left: "70%", top: "36%", color: "#e28ad0", delay: "-3.1s" },
  { key: "bl6", left: "12%", top: "42%", color: "#f08a3a", delay: "-1.9s" },
] as const;

const PLANES = [
  { key: "p1", top: "120px", delay: "0s", duration: "18s" },
  { key: "p2", top: "210px", delay: "-7s", duration: "22s" },
  { key: "p3", top: "86px", delay: "-12s", duration: "20s" },
] as const;

const CONFETTI_COLORS = ["#e24b4b", "#f0c04a", "#4aa0e2", "#6ecf6a", "#fff4d2", "#e28ad0"] as const;

const CONFETTI = (() => {
  const random = createSceneRandom(83);
  return Array.from({ length: 14 }, (_, index) => {
    const duration = 8 + random() * 6;
    return {
      key: "cf" + index,
      className: styles.flake + " " + (index % 2 === 0 ? styles.driftA : styles.driftB),
      style: {
        left: (random() * 100).toFixed(2) + "%",
        width: Math.round(6 + random() * 6) + "px",
        height: Math.round(8 + random() * 8) + "px",
        background: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        opacity: (0.5 + random() * 0.4).toFixed(2),
        animationDuration: duration.toFixed(1) + "s",
        animationDelay: (-random() * duration).toFixed(1) + "s",
      },
    };
  });
})();

const BOKEH: readonly BokehLight[] = [
  { key: "e1", x: 220, y: 980, sizePx: 160, color: "rgba(255, 214, 120, 0.18)" },
  { key: "e2", x: 1600, y: 900, sizePx: 140, color: "rgba(120, 180, 80, 0.16)" },
  { key: "e3", x: 1560, y: 160, sizePx: 110, color: "rgba(255, 230, 160, 0.2)" },
];

// Summer kickoff over rolling hills: a schoolhouse, balloons and paper airplanes
// celebrate the last day while a darkened sky band keeps the numerals readable.
export const EndOfSchoolYearCountdownScene = ({
  countdown,
  translate,
}: {
  countdown: CountdownSnapshot;
  translate: Translate;
}) => (
  <div
    class={styles.scene}
    data-christmas-countdown={countdown.kind}
    data-countdown-event={countdown.eventId}
    data-countdown-art="endOfSchoolYear"
  >
    <span class={styles.beams} />
    <span class={styles.sun} />
    <div class={styles.hills + " " + motion.parallaxFar} aria-hidden="true">
      <svg class={styles.hillsArt} viewBox="0 0 1960 520">
        <defs>
          <linearGradient id="school-hill-far" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#8fbf5a" />
            <stop offset="1" stop-color="#5e8a38" />
          </linearGradient>
          <linearGradient id="school-hill-near" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#6ea344" />
            <stop offset="1" stop-color="#3f6a28" />
          </linearGradient>
        </defs>
        <path d="M0 180 Q280 80 560 160 T1120 140 T1680 170 T1960 130 V520 H0 Z" fill="url(#school-hill-far)" />
        <path d="M0 260 Q340 180 700 250 T1400 230 T1960 250 V520 H0 Z" fill="url(#school-hill-near)" />
        <path d="M0 340 Q420 290 860 340 T1960 320 V520 H0 Z" fill="#345c22" />
      </svg>
    </div>
    <div class={styles.school + " " + motion.parallaxMid} aria-hidden="true">
      <svg class={styles.schoolArt} viewBox="0 0 420 360">
        <rect x="78" y="148" width="250" height="168" fill="#c45a3a" />
        <polygon points="58,156 203,62 348,156" fill="#8a3a28" />
        <rect x="176" y="228" width="54" height="88" fill="#5a2c1c" />
        <rect x="108" y="188" width="42" height="48" fill="#ffe7a3" />
        <rect x="256" y="188" width="42" height="48" fill="#ffe7a3" />
        <rect x="186" y="28" width="34" height="78" fill="#a84832" />
        <polygon points="176,36 203,4 230,36" fill="#8a3a28" />
        <circle cx="203" cy="58" r="10" fill="#f0d48a" />
        <path d="M203 58 L203 50" stroke="#5a2c1c" stroke-width="2" />
        <rect x="198" y="4" width="4" height="18" fill="#5a2c1c" />
        <polygon points="202,4 228,12 202,20" fill="#e24b4b" />
        <rect x="70" y="308" width="266" height="16" fill="#6a8a3a" />
      </svg>
    </div>
    <div class={styles.balloons} aria-hidden="true">
      {BALLOONS.map((balloon) => (
        <span
          key={balloon.key}
          class={styles.balloon}
          style={{ left: balloon.left, top: balloon.top, animationDelay: balloon.delay }}
        >
          <PartyBalloon class={styles.balloonArt} color={balloon.color} />
        </span>
      ))}
    </div>
    <div class={styles.planes} aria-hidden="true">
      {PLANES.map((plane) => (
        <span
          key={plane.key}
          class={styles.plane}
          style={{ top: plane.top, animationDelay: plane.delay, animationDuration: plane.duration }}
        >
          <svg class={styles.planeArt} viewBox="0 0 92 36">
            <polygon points="4,20 70,8 88,18 70,28" fill="#fff8ec" />
            <polygon points="40,18 52,4 58,18" fill="#f0e0c0" />
            <polygon points="40,20 54,32 58,20" fill="#e8d4b0" />
          </svg>
        </span>
      ))}
    </div>
    {countdown.kind === "celebration" ? (
      <Celebration eventId={countdown.eventId} translate={translate} />
    ) : (
      <CountdownDisplay countdown={countdown} translate={translate} />
    )}
    <div class={styles.confetti} aria-hidden="true">
      {CONFETTI.map((flake) => (
        <span key={flake.key} class={flake.className} style={flake.style} />
      ))}
    </div>
    <Bokeh lights={BOKEH} />
  </div>
);
