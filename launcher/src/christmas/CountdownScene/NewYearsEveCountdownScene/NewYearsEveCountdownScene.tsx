import type { Translate } from "../../../shared/i18n/createTranslations";
import { Bokeh, type BokehLight } from "../../Bokeh/Bokeh";
import type { CountdownSnapshot } from "../../christmasCountdown";
import { flatMap } from "../../flatMap";
import motion from "../../sceneMotion.module.css";
import { createSceneRandom } from "../../sceneRandom";
import { StarField } from "../../StarField/StarField";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";
import { FireworkBurst } from "../FireworkBurst/FireworkBurst";

import styles from "./NewYearsEveCountdownScene.module.css";

const BUILDINGS = [
  { key: "a", x: 0, w: 92, h: 168 },
  { key: "b", x: 86, w: 70, h: 214 },
  { key: "c", x: 150, w: 110, h: 146 },
  { key: "d", x: 252, w: 64, h: 248 },
  { key: "e", x: 310, w: 128, h: 188 },
  { key: "f", x: 430, w: 78, h: 132 },
  { key: "g", x: 500, w: 96, h: 206 },
  { key: "h", x: 590, w: 72, h: 158 },
  { key: "i", x: 654, w: 118, h: 236 },
  { key: "j", x: 764, w: 84, h: 174 },
  { key: "k", x: 840, w: 102, h: 198 },
  { key: "l", x: 934, w: 68, h: 142 },
  { key: "m", x: 994, w: 124, h: 220 },
  { key: "n", x: 1110, w: 76, h: 164 },
  { key: "o", x: 1178, w: 108, h: 246 },
  { key: "p", x: 1280, w: 88, h: 176 },
  { key: "q", x: 1360, w: 70, h: 128 },
  { key: "tower", x: 1488, w: 92, h: 318 },
  { key: "r", x: 1574, w: 86, h: 188 },
  { key: "s", x: 1652, w: 114, h: 228 },
  { key: "t", x: 1758, w: 74, h: 154 },
  { key: "u", x: 1824, w: 136, h: 204 },
] as const;

const WINDOWS = flatMap(BUILDINGS, (building) => {
  const cols = Math.max(2, Math.floor(building.w / 22));
  const rows = Math.max(3, Math.floor(building.h / 28));
  return Array.from({ length: cols * rows }, (_, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      key: building.key + index,
      x: building.x + 10 + col * 20,
      y: 460 - building.h + 18 + row * 26,
      lit: (index + building.x) % 3 !== 0,
    };
  }).filter((pane) => pane.y < 430);
});

const BURSTS = [
  { key: "b1", x: 168, y: 128, delay: "0s", color: "#f0d48a" },
  { key: "b2", x: 1620, y: 142, delay: "-1.6s", color: "#ffe7b0" },
  { key: "b3", x: 980, y: 96, delay: "-3.1s", color: "#fff4d2" },
  { key: "b4", x: 118, y: 268, delay: "-2.2s", color: "#e8c070" },
  { key: "b5", x: 1380, y: 230, delay: "-4.0s", color: "#f6e2b0" },
] as const;

const CONFETTI = (() => {
  const random = createSceneRandom(71);
  return Array.from({ length: 16 }, (_, index) => {
    const duration = 9 + random() * 6;
    return {
      key: "c" + index,
      className: styles.flake + " " + (index % 2 === 0 ? styles.driftA : styles.driftB),
      style: {
        left: (random() * 100).toFixed(2) + "%",
        width: Math.round(5 + random() * 6) + "px",
        height: Math.round(8 + random() * 8) + "px",
        background: index % 3 === 0 ? "#fff4d2" : "#f0d48a",
        opacity: (0.45 + random() * 0.45).toFixed(2),
        animationDuration: duration.toFixed(1) + "s",
        animationDelay: (-random() * duration).toFixed(1) + "s",
      },
    };
  });
})();

const SPARKLES = [
  { key: "s1", left: "12%", top: "22%", delay: "0s" },
  { key: "s2", left: "78%", top: "18%", delay: "-1.1s" },
  { key: "s3", left: "24%", top: "38%", delay: "-2.0s" },
  { key: "s4", left: "88%", top: "34%", delay: "-0.6s" },
  { key: "s5", left: "8%", top: "48%", delay: "-1.7s" },
  { key: "s6", left: "64%", top: "14%", delay: "-2.4s" },
] as const;

const BOKEH: readonly BokehLight[] = [
  { key: "n1", x: 180, y: 980, sizePx: 180, color: "rgba(240, 196, 110, 0.2)" },
  { key: "n2", x: 1540, y: 860, sizePx: 150, color: "rgba(255, 214, 140, 0.18)" },
  { key: "n3", x: 960, y: 1020, sizePx: 130, color: "rgba(255, 180, 90, 0.16)" },
  { key: "n4", x: 420, y: 240, sizePx: 90, color: "rgba(255, 230, 170, 0.12)" },
];

// Midnight over a gold-lit city: fireworks bloom above a clock-tower skyline while
// champagne confetti drifts past the countdown.
export const NewYearsEveCountdownScene = ({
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
    data-countdown-art="newYearsEve"
  >
    <StarField />
    <div class={styles.fireworks} aria-hidden="true">
      {BURSTS.map((burst) => (
        <div key={burst.key}>
          <span
            class={styles.rocket}
            style={{ left: burst.x + "px", top: burst.y + 70 + "px", animationDelay: burst.delay }}
          />
          <span class={styles.burst} style={{ left: burst.x + "px", top: burst.y + "px", animationDelay: burst.delay }}>
            <FireworkBurst class={styles.burstArt} color={burst.color} size={220} />
          </span>
        </div>
      ))}
      {SPARKLES.map((sparkle) => (
        <span
          key={sparkle.key}
          class={styles.sparkle}
          style={{ left: sparkle.left, top: sparkle.top, animationDelay: sparkle.delay }}
        />
      ))}
    </div>
    <div class={styles.skyline + " " + motion.parallaxFar} aria-hidden="true">
      <svg class={styles.skylineArt} viewBox="0 0 1960 460">
        <defs>
          <linearGradient id="nye-skyline-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#1a2148" />
            <stop offset="1" stop-color="#070b1c" />
          </linearGradient>
          <linearGradient id="nye-skyline-near" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#12182f" />
            <stop offset="1" stop-color="#050814" />
          </linearGradient>
        </defs>
        <path d="M0 300 Q480 250 960 286 T1960 268 V460 H0 Z" fill="#10162e" />
        {BUILDINGS.map((building) => (
          <rect
            key={building.key}
            x={building.x}
            y={460 - building.h}
            width={building.w}
            height={building.h}
            fill="url(#nye-skyline-fill)"
          />
        ))}
        {WINDOWS.map((pane) => (
          <rect
            key={pane.key}
            x={pane.x}
            y={pane.y}
            width="8"
            height="12"
            fill={pane.lit ? "#f0c878" : "#2a3158"}
            opacity={pane.lit ? "0.9" : "0.45"}
          />
        ))}
        <rect x="1518" y="52" width="32" height="96" fill="#1a2148" />
        <polygon points="1510,60 1534,8 1558,60" fill="#243056" />
        <circle cx="1534" cy="150" r="30" fill="#1c2444" stroke="#f0d48a" stroke-width="3" />
        <path d="M1534 150 L1534 130" stroke="#fff6dc" stroke-width="3" stroke-linecap="round" />
        <path d="M1534 150 L1550 158" stroke="#f0d48a" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="1534" cy="150" r="3" fill="#fff6dc" />
        <path d="M0 392 Q420 360 860 388 T1960 372 V460 H0 Z" fill="url(#nye-skyline-near)" />
      </svg>
      <span class={styles.clockGlow} />
      <span class={styles.ball} />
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
