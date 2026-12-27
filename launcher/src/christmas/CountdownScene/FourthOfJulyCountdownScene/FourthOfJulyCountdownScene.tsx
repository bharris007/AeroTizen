import type { Translate } from "../../../shared/i18n/createTranslations";
import { Bokeh, type BokehLight } from "../../Bokeh/Bokeh";
import type { CountdownSnapshot } from "../../christmasCountdown";
import motion from "../../sceneMotion.module.css";
import { StarField } from "../../StarField/StarField";
import { Celebration } from "../Celebration";
import { CountdownDisplay } from "../CountdownDisplay";
import { FireworkBurst } from "../FireworkBurst/FireworkBurst";

import styles from "./FourthOfJulyCountdownScene.module.css";

const BURSTS = [
  { key: "j1", x: 150, y: 118, delay: "0s", color: "#e24b4b" },
  { key: "j2", x: 1640, y: 128, delay: "-1.5s", color: "#f4efe2" },
  { key: "j3", x: 980, y: 88, delay: "-2.8s", color: "#5a7ee0" },
  { key: "j4", x: 460, y: 240, delay: "-3.6s", color: "#f4efe2" },
  { key: "j5", x: 1420, y: 220, delay: "-0.9s", color: "#e24b4b" },
  { key: "j6", x: 1180, y: 168, delay: "-4.2s", color: "#5a7ee0" },
] as const;

const SPARKLES = [
  { key: "s1", left: "14%", top: "20%", delay: "0s" },
  { key: "s2", left: "82%", top: "16%", delay: "-1.2s" },
  { key: "s3", left: "28%", top: "34%", delay: "-2.1s" },
  { key: "s4", left: "72%", top: "30%", delay: "-0.7s" },
  { key: "s5", left: "8%", top: "44%", delay: "-1.8s" },
] as const;

const TREES = [
  { key: "t1", x: 40, h: 150 },
  { key: "t2", x: 130, h: 190 },
  { key: "t3", x: 230, h: 140 },
  { key: "t4", x: 330, h: 210 },
  { key: "t5", x: 450, h: 160 },
  { key: "t6", x: 560, h: 200 },
  { key: "t7", x: 680, h: 130 },
  { key: "t8", x: 790, h: 180 },
  { key: "t9", x: 910, h: 150 },
  { key: "t10", x: 1030, h: 210 },
  { key: "t11", x: 1160, h: 140 },
  { key: "t12", x: 1270, h: 190 },
  { key: "t13", x: 1390, h: 160 },
  { key: "t14", x: 1510, h: 200 },
  { key: "t15", x: 1630, h: 145 },
  { key: "t16", x: 1740, h: 185 },
  { key: "t17", x: 1850, h: 155 },
] as const;

const BOKEH: readonly BokehLight[] = [
  { key: "f1", x: 280, y: 980, sizePx: 150, color: "rgba(226, 75, 75, 0.16)" },
  { key: "f2", x: 980, y: 1000, sizePx: 140, color: "rgba(244, 239, 226, 0.12)" },
  { key: "f3", x: 1640, y: 970, sizePx: 150, color: "rgba(80, 120, 220, 0.16)" },
];

const treePath = (x: number, height: number) => {
  const base = 210;
  const top = base - height;
  return (
    "M" +
    x +
    " " +
    base +
    " L" +
    (x + 22) +
    " " +
    (top + height * 0.42) +
    " L" +
    (x + 10) +
    " " +
    (top + height * 0.42) +
    " L" +
    (x + 36) +
    " " +
    top +
    " L" +
    (x + 62) +
    " " +
    (top + height * 0.42) +
    " L" +
    (x + 50) +
    " " +
    (top + height * 0.42) +
    " L" +
    (x + 72) +
    " " +
    base +
    " Z"
  );
};

// A summer night over a still lake: red, white and blue fireworks bloom above a
// silhouetted treeline and shimmer on the water.
export const FourthOfJulyCountdownScene = ({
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
    data-countdown-art="fourthOfJuly"
  >
    <StarField />
    <div class={styles.fireworks} aria-hidden="true">
      {BURSTS.map((burst) => (
        <div key={burst.key}>
          <span
            class={styles.rocket}
            style={{ left: burst.x + "px", top: burst.y + 74 + "px", animationDelay: burst.delay }}
          />
          <span class={styles.burst} style={{ left: burst.x + "px", top: burst.y + "px", animationDelay: burst.delay }}>
            <FireworkBurst class={styles.burstArt} color={burst.color} size={230} />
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
    <div class={styles.shore + " " + motion.parallaxFar} aria-hidden="true">
      <svg class={styles.shoreArt} viewBox="0 0 1960 380">
        <path d="M0 210 Q480 170 980 206 T1960 188 V380 H0 Z" fill="#0a1420" />
        {TREES.map((tree) => (
          <path key={tree.key} d={treePath(tree.x, tree.h)} fill="#071018" />
        ))}
      </svg>
    </div>
    <div class={styles.lake} aria-hidden="true">
      <svg class={styles.lakeArt} viewBox="0 0 1920 220">
        <defs>
          <linearGradient id="july-lake" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#16304a" />
            <stop offset="1" stop-color="#071018" />
          </linearGradient>
        </defs>
        <path d="M0 28 Q480 8 960 30 T1920 22 V220 H0 Z" fill="url(#july-lake)" />
      </svg>
      <span class={styles.reflection} />
    </div>
    {countdown.kind === "celebration" ? (
      <Celebration eventId={countdown.eventId} translate={translate} />
    ) : (
      <CountdownDisplay countdown={countdown} translate={translate} />
    )}
    <Bokeh lights={BOKEH} />
  </div>
);
