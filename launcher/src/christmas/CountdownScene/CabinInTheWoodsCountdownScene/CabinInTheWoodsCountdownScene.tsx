import type { Translate } from "../../../shared/i18n/createTranslations";
import { Bokeh, type BokehLight } from "../../Bokeh/Bokeh";
import type { CountdownSnapshot } from "../../christmasCountdown";
import motion from "../../sceneMotion.module.css";
import { createSceneRandom } from "../../sceneRandom";
import { StarField } from "../../StarField/StarField";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";

import styles from "./CabinInTheWoodsCountdownScene.module.css";

const PINES = [
  { key: "p1", x: 20, h: 210 },
  { key: "p2", x: 110, h: 260 },
  { key: "p3", x: 210, h: 190 },
  { key: "p4", x: 300, h: 280 },
  { key: "p5", x: 410, h: 220 },
  { key: "p6", x: 510, h: 300 },
  { key: "p7", x: 630, h: 200 },
  { key: "p8", x: 730, h: 250 },
  { key: "p9", x: 840, h: 180 },
  { key: "p10", x: 940, h: 270 },
  { key: "p11", x: 1060, h: 210 },
  { key: "p12", x: 1160, h: 290 },
  { key: "p13", x: 1280, h: 170 },
  { key: "p14", x: 1760, h: 240 },
  { key: "p15", x: 1860, h: 200 },
] as const;

const FIREFLIES = (() => {
  const random = createSceneRandom(97);
  return Array.from({ length: 10 }, (_, index) => ({
    key: "f" + index,
    style: {
      left: (18 + random() * 70).toFixed(2) + "%",
      top: (42 + random() * 40).toFixed(2) + "%",
      animationDelay: (-random() * 4.8).toFixed(1) + "s",
      animationDuration: (3.6 + random() * 2.4).toFixed(1) + "s",
    },
  }));
})();

const SPARKS = [
  { key: "sp1", left: "46px", top: "28px", delay: "0s" },
  { key: "sp2", left: "62px", top: "36px", delay: "-0.7s" },
  { key: "sp3", left: "34px", top: "22px", delay: "-1.4s" },
  { key: "sp4", left: "54px", top: "18px", delay: "-1.9s" },
] as const;

const SMOKE = [
  { key: "sm1", delay: "0s" },
  { key: "sm2", delay: "-4.2s" },
] as const;

const BOKEH: readonly BokehLight[] = [
  { key: "c1", x: 1480, y: 900, sizePx: 170, color: "rgba(255, 170, 80, 0.2)" },
  { key: "c2", x: 1320, y: 940, sizePx: 120, color: "rgba(255, 140, 60, 0.18)" },
  { key: "c3", x: 240, y: 980, sizePx: 140, color: "rgba(80, 120, 90, 0.16)" },
];

const pinePath = (x: number, height: number) => {
  const base = 440;
  const top = base - height;
  const mid = x + 42;
  return (
    "M" +
    x +
    " " +
    base +
    " L" +
    (mid - 18) +
    " " +
    (top + height * 0.62) +
    " L" +
    (x + 8) +
    " " +
    (top + height * 0.62) +
    " L" +
    (mid - 10) +
    " " +
    (top + height * 0.38) +
    " L" +
    (x + 16) +
    " " +
    (top + height * 0.38) +
    " L" +
    mid +
    " " +
    top +
    " L" +
    (x + 68) +
    " " +
    (top + height * 0.38) +
    " L" +
    (mid + 10) +
    " " +
    (top + height * 0.38) +
    " L" +
    (x + 76) +
    " " +
    (top + height * 0.62) +
    " L" +
    (mid + 18) +
    " " +
    (top + height * 0.62) +
    " L" +
    (x + 84) +
    " " +
    base +
    " Z"
  );
};

// Smoky Mountain twilight: a warm cabin, campfire and fireflies sit under misty
// ridges while the countdown stays in the starlit sky.
export const CabinInTheWoodsCountdownScene = ({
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
    data-countdown-art="cabinInTheWoods"
  >
    <StarField />
    <span class={styles.moon} />
    <span class={styles.moonCut} />
    <div class={styles.ridges + " " + motion.parallaxFar} aria-hidden="true">
      <svg class={styles.ridgesArt} viewBox="0 0 1960 420">
        <defs>
          <linearGradient id="cabin-ridge-far" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#2a3458" />
            <stop offset="1" stop-color="#161e34" />
          </linearGradient>
          <linearGradient id="cabin-ridge-mid" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#1c2a3c" />
            <stop offset="1" stop-color="#101820" />
          </linearGradient>
        </defs>
        <path
          d="M0 220 L140 120 L260 188 L420 78 L580 168 L740 96 L920 176 L1100 70 L1280 160 L1460 88 L1640 172 L1800 110 L1960 168 V420 H0 Z"
          fill="url(#cabin-ridge-far)"
        />
        <path
          d="M0 280 L180 190 L340 250 L520 150 L700 236 L900 168 L1100 248 L1320 156 L1540 240 L1740 178 L1960 230 V420 H0 Z"
          fill="url(#cabin-ridge-mid)"
        />
      </svg>
    </div>
    <div class={styles.mist + " " + motion.ambient} />
    <div class={styles.forest + " " + motion.parallaxMid} aria-hidden="true">
      <svg class={styles.forestArt} viewBox="0 0 1980 440">
        <path d="M0 300 Q480 250 980 292 T1980 270 V440 H0 Z" fill="#0f2418" />
        {PINES.map((pine) => (
          <path key={pine.key} d={pinePath(pine.x, pine.h)} fill="#0a1c12" />
        ))}
      </svg>
    </div>
    <div class={styles.cabin + " " + motion.parallaxNear} aria-hidden="true">
      <svg class={styles.cabinArt} viewBox="0 0 420 320">
        <rect x="78" y="128" width="250" height="150" fill="#6a4324" />
        <path d="M78 148 H328 M78 176 H328 M78 204 H328 M78 232 H328 M78 260 H328" stroke="#5a381c" stroke-width="3" />
        <polygon points="52,136 203,42 354,136" fill="#8a4e28" />
        <rect x="248" y="58" width="28" height="62" fill="#4a3018" />
        <rect x="242" y="52" width="40" height="10" fill="#3a2414" />
        <rect x="112" y="168" width="52" height="58" fill="#ffcf7e" />
        <rect x="248" y="168" width="52" height="58" fill="#ffc06a" />
        <path d="M138 168 V226 M112 197 H164 M274 168 V226 M248 197 H300" stroke="#6a4324" stroke-width="3" />
        <rect x="186" y="198" width="42" height="80" fill="#3b2414" />
        <rect x="64" y="270" width="278" height="18" fill="#1a2c18" />
      </svg>
      <span class={styles.windowGlow} style={{ left: "92px", top: "148px" }} />
      <span class={styles.windowGlow} style={{ left: "228px", top: "148px", animationDelay: "-1.4s" }} />
      {SMOKE.map((puff) => (
        <span key={puff.key} class={styles.smoke} style={{ left: "252px", top: "42px", animationDelay: puff.delay }} />
      ))}
    </div>
    <div class={styles.fire} aria-hidden="true">
      <span class={styles.flame} />
      <span class={styles.flameCore} />
      {SPARKS.map((spark) => (
        <span
          key={spark.key}
          class={styles.spark}
          style={{ left: spark.left, top: spark.top, animationDelay: spark.delay }}
        />
      ))}
      <svg class={styles.logs} viewBox="0 0 150 48" width="150" height="48">
        <ellipse cx="75" cy="34" rx="56" ry="12" fill="#2a1a10" />
        <path d="M34 36 L58 20 L86 36 L116 18" stroke="#5a3a22" stroke-width="7" fill="none" stroke-linecap="round" />
      </svg>
    </div>
    <div class={styles.fireflies} aria-hidden="true">
      {FIREFLIES.map((fly) => (
        <span key={fly.key} class={styles.firefly} style={fly.style} />
      ))}
    </div>
    {countdown.kind === "celebration" ? (
      <Celebration eventId={countdown.eventId} translate={translate} />
    ) : (
      <CountdownDisplay countdown={countdown} translate={translate} />
    )}
    <Bokeh lights={BOKEH} />
  </div>
);
