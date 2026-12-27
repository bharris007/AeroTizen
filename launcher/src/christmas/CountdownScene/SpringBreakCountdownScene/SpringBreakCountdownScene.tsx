import type { Translate } from "../../../shared/i18n/createTranslations";
import { Bokeh, type BokehLight } from "../../Bokeh/Bokeh";
import type { CountdownSnapshot } from "../../christmasCountdown";
import motion from "../../sceneMotion.module.css";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";

import { DriftCloud } from "./DriftCloud";
import { PalmTree } from "./PalmTree";
import styles from "./SpringBreakCountdownScene.module.css";

const CLOUDS = [
  { key: "c1", left: "8%", top: "78px", width: 280, delay: "0s" },
  { key: "c2", left: "38%", top: "42px", width: 220, delay: "-6s" },
  { key: "c3", left: "62%", top: "108px", width: 190, delay: "-11s" },
] as const;

const BOKEH: readonly BokehLight[] = [
  { key: "s1", x: 240, y: 980, sizePx: 170, color: "rgba(255, 214, 140, 0.18)" },
  { key: "s2", x: 1680, y: 940, sizePx: 150, color: "rgba(255, 180, 110, 0.16)" },
  { key: "s3", x: 1540, y: 180, sizePx: 120, color: "rgba(255, 236, 180, 0.2)" },
];

// A sun-drenched beach: palms frame rolling turquoise water while the countdown
// sits in a darkened band of sky so the white numerals stay readable.
export const SpringBreakCountdownScene = ({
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
    data-countdown-art="springBreak"
  >
    <span class={styles.sunShimmer} />
    <span class={styles.sun} />
    <div class={styles.clouds + " " + motion.ambient} aria-hidden="true">
      {CLOUDS.map((cloud) => (
        <span
          key={cloud.key}
          class={styles.cloud}
          style={{ left: cloud.left, top: cloud.top, animationDelay: cloud.delay }}
        >
          <DriftCloud class={styles.cloudArt} width={cloud.width} />
        </span>
      ))}
    </div>
    <div class={styles.birds} aria-hidden="true">
      <svg class={styles.birdArt} viewBox="0 0 80 28">
        <path
          d="M4 16 Q14 6 24 16 Q34 6 44 16"
          stroke="#1a3a44"
          stroke-width="2.4"
          fill="none"
          stroke-linecap="round"
        />
        <path d="M40 12 Q48 4 56 12 Q64 4 72 12" stroke="#1a3a44" stroke-width="2" fill="none" stroke-linecap="round" />
      </svg>
    </div>
    <div class={styles.ocean} aria-hidden="true">
      <svg class={styles.wave + " " + styles.waveFar + " " + styles.waveArt} viewBox="0 0 2080 280">
        <path d="M0 70 Q180 28 360 70 T720 70 T1080 70 T1440 70 T1800 70 T2080 70 V280 H0 Z" fill="#1aa3b4" />
      </svg>
      <svg class={styles.wave + " " + styles.waveMid + " " + styles.waveArt} viewBox="0 0 2080 280">
        <path d="M0 86 Q200 42 400 86 T800 86 T1200 86 T1600 86 T2080 80 V280 H0 Z" fill="#148898" />
        <path
          d="M0 108 Q220 78 440 108 T880 108 T1320 108 T1760 108 T2080 100"
          stroke="rgba(255,255,255,0.28)"
          stroke-width="6"
          fill="none"
        />
      </svg>
      <svg class={styles.wave + " " + styles.waveNear + " " + styles.waveArt} viewBox="0 0 2080 280">
        <path d="M0 110 Q210 64 420 110 T840 110 T1260 110 T1680 110 T2080 104 V280 H0 Z" fill="#0e6f7c" />
      </svg>
    </div>
    <div class={styles.beach + " " + motion.parallaxNear} aria-hidden="true">
      <svg class={styles.beachArt} viewBox="0 0 2000 280">
        <defs>
          <linearGradient id="spring-beach-sand" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#f0d29a" />
            <stop offset="0.45" stop-color="#e0b56a" />
            <stop offset="1" stop-color="#c49248" />
          </linearGradient>
        </defs>
        <path d="M0 48 Q360 8 780 42 Q1240 82 1620 28 Q1840 6 2000 40 V280 H0 Z" fill="url(#spring-beach-sand)" />
        <path
          d="M0 92 Q480 58 980 88 Q1480 118 2000 74"
          stroke="rgba(255, 244, 214, 0.45)"
          stroke-width="10"
          fill="none"
        />
      </svg>
    </div>
    <div class={styles.palmLeft} aria-hidden="true">
      <PalmTree class={styles.palmArt} />
    </div>
    <div class={styles.palmRight} aria-hidden="true">
      <PalmTree class={styles.palmArt} flip />
    </div>
    {countdown.kind === "celebration" ? (
      <Celebration eventId={countdown.eventId} translate={translate} />
    ) : (
      <CountdownDisplay countdown={countdown} translate={translate} />
    )}
    <Bokeh lights={BOKEH} />
  </div>
);
