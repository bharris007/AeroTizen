import type { CountdownEventId } from "../../christmasCountdown";

import styles from "./IllustratedCountdownScene.module.css";
import { MapleLeaf } from "./MapleLeaf";

type IllustratedEventId = Exclude<CountdownEventId, "christmas">;

const SPARKLES = [
  { key: "s1", left: "12%", top: "16%", delay: "0s" },
  { key: "s2", left: "28%", top: "10%", delay: "-1.1s" },
  { key: "s3", left: "46%", top: "18%", delay: "-0.4s" },
  { key: "s4", left: "63%", top: "12%", delay: "-1.8s" },
  { key: "s5", left: "78%", top: "20%", delay: "-0.7s" },
  { key: "s6", left: "18%", top: "28%", delay: "-2.2s" },
  { key: "s7", left: "86%", top: "14%", delay: "-1.4s" },
  { key: "s8", left: "54%", top: "8%", delay: "-2.6s" },
] as const;

const BOKEH = [
  { key: "b1", left: "8%", top: "72%", delay: "0s", size: "18px" },
  { key: "b2", left: "22%", top: "84%", delay: "-3s", size: "26px" },
  { key: "b3", left: "71%", top: "78%", delay: "-6s", size: "16px" },
  { key: "b4", left: "88%", top: "68%", delay: "-1.5s", size: "22px" },
  { key: "b5", left: "41%", top: "88%", delay: "-4.2s", size: "14px" },
  { key: "b6", left: "58%", top: "74%", delay: "-7.4s", size: "20px" },
] as const;

const MOTES = [
  { key: "m1", left: "18%", top: "22%", delay: "0s" },
  { key: "m2", left: "34%", top: "38%", delay: "-4s" },
  { key: "m3", left: "52%", top: "18%", delay: "-8s" },
  { key: "m4", left: "67%", top: "32%", delay: "-2s" },
  { key: "m5", left: "79%", top: "24%", delay: "-6s" },
  { key: "m6", left: "43%", top: "46%", delay: "-10s" },
] as const;

const CONFETTI = [
  { key: "c1", left: "14%", delay: "0s", color: "#f0d48a" },
  { key: "c2", left: "27%", delay: "-2.4s", color: "#e24b4b" },
  { key: "c3", left: "41%", delay: "-4.8s", color: "#5a7ee0" },
  { key: "c4", left: "58%", delay: "-1.2s", color: "#7dce6a" },
  { key: "c5", left: "73%", delay: "-3.6s", color: "#f0d48a" },
  { key: "c6", left: "86%", delay: "-6s", color: "#e8a0d0" },
] as const;

const EMBERS = [
  { key: "e1", left: "46%", top: "78%", delay: "0s" },
  { key: "e2", left: "49%", top: "80%", delay: "-1.2s" },
  { key: "e3", left: "52%", top: "77%", delay: "-2.4s" },
  { key: "e4", left: "48%", top: "82%", delay: "-0.7s" },
] as const;

const CABIN_EMBERS = [
  { key: "ce1", left: "74.2%", top: "90.4%", delay: "0s" },
  { key: "ce2", left: "75.6%", top: "91.2%", delay: "-1.1s" },
  { key: "ce3", left: "76.8%", top: "89.8%", delay: "-2.2s" },
  { key: "ce4", left: "73.8%", top: "91.6%", delay: "-0.6s" },
] as const;

const WINTER_STARS = [
  { key: "ws1", left: "18%", top: "10%", delay: "0s" },
  { key: "ws2", left: "31%", top: "16%", delay: "-1.2s" },
  { key: "ws3", left: "44%", top: "8%", delay: "-0.5s" },
  { key: "ws4", left: "57%", top: "14%", delay: "-1.8s" },
  { key: "ws5", left: "22%", top: "22%", delay: "-2.4s" },
  { key: "ws6", left: "49%", top: "20%", delay: "-0.9s" },
] as const;

const HALOS = [
  { key: "h1", left: "16%", top: "18%", delay: "0s", color: "rgba(240, 212, 138, 0.42)" },
  { key: "h2", left: "78%", top: "16%", delay: "-1.8s", color: "rgba(255, 230, 170, 0.36)" },
  { key: "h3", left: "48%", top: "12%", delay: "-3.2s", color: "rgba(240, 196, 110, 0.3)" },
] as const;

const JULY_HALOS = [
  { key: "j1", left: "18%", top: "16%", delay: "0s", color: "rgba(226, 75, 75, 0.4)" },
  { key: "j2", left: "74%", top: "14%", delay: "-1.6s", color: "rgba(90, 126, 224, 0.38)" },
  { key: "j3", left: "48%", top: "20%", delay: "-3s", color: "rgba(244, 239, 226, 0.32)" },
] as const;

const LEAVES = [
  { key: "l1", left: "8%", delay: "0s", duration: "18s" },
  { key: "l2", left: "28%", delay: "-5s", duration: "22s" },
  { key: "l3", left: "52%", delay: "-9s", duration: "20s" },
  { key: "l4", left: "74%", delay: "-3s", duration: "24s" },
  { key: "l5", left: "88%", delay: "-12s", duration: "19s" },
] as const;

const Sparkles = () =>
  SPARKLES.map((sparkle) => (
    <span
      key={sparkle.key}
      class={styles.sparkle}
      style={{ left: sparkle.left, top: sparkle.top, animationDelay: sparkle.delay }}
    />
  ));

const Motes = () =>
  MOTES.map((mote) => (
    <span key={mote.key} class={styles.mote} style={{ left: mote.left, top: mote.top, animationDelay: mote.delay }} />
  ));

export const IllustratedAtmosphere = ({ eventId }: { eventId: IllustratedEventId }) => {
  if (eventId === "newYearsEve") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        <Sparkles />
        {BOKEH.map((light) => (
          <span
            key={light.key}
            class={styles.bokeh}
            style={{
              left: light.left,
              top: light.top,
              width: light.size,
              height: light.size,
              animationDelay: light.delay,
            }}
          />
        ))}
        {HALOS.map((halo) => (
          <span
            key={halo.key}
            class={styles.halo}
            style={{
              left: halo.left,
              top: halo.top,
              background: "radial-gradient(circle closest-side, " + halo.color + " 0%, rgba(0, 0, 0, 0) 100%)",
              animationDelay: halo.delay,
            }}
          />
        ))}
      </div>
    );
  }
  if (eventId === "springBreak") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        <span class={styles.sunPulse} />
        <Motes />
      </div>
    );
  }
  if (eventId === "endOfSchoolYear") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        <span class={styles.sunbeam} />
        <Motes />
        {CONFETTI.map((flake) => (
          <span
            key={flake.key}
            class={styles.confetti}
            style={{ left: flake.left, background: flake.color, animationDelay: flake.delay }}
          />
        ))}
      </div>
    );
  }
  if (eventId === "cabinInTheWoods") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        {WINTER_STARS.map((star) => (
          <span
            key={star.key}
            class={styles.winterStar}
            style={{ left: star.left, top: star.top, animationDelay: star.delay }}
          />
        ))}
        <span class={styles.cabinGlow} />
        <span class={styles.chimneyGlow} />
        <span class={styles.firepitGlow} />
        {CABIN_EMBERS.map((ember) => (
          <span
            key={ember.key}
            class={styles.ember}
            style={{ left: ember.left, top: ember.top, animationDelay: ember.delay }}
          />
        ))}
      </div>
    );
  }
  if (eventId === "fourthOfJuly") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        <Sparkles />
        {JULY_HALOS.map((halo) => (
          <span
            key={halo.key}
            class={styles.halo}
            style={{
              left: halo.left,
              top: halo.top,
              background: "radial-gradient(circle closest-side, " + halo.color + " 0%, rgba(0, 0, 0, 0) 100%)",
              animationDelay: halo.delay,
            }}
          />
        ))}
        <span class={styles.lakeShimmer} />
      </div>
    );
  }
  if (eventId === "backToSchool") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        <Motes />
      </div>
    );
  }
  if (eventId === "fallBreak") {
    return (
      <div class={styles.atmosphere} aria-hidden="true">
        {LEAVES.map((leaf) => (
          <span
            key={leaf.key}
            class={styles.leaf}
            style={{ left: leaf.left, animationDelay: leaf.delay, animationDuration: leaf.duration }}
          >
            <MapleLeaf class={styles.leafArt} />
          </span>
        ))}
      </div>
    );
  }
  return (
    <div class={styles.atmosphere} aria-hidden="true">
      <span class={styles.lanternGlow} />
      {EMBERS.map((ember) => (
        <span
          key={ember.key}
          class={styles.ember}
          style={{ left: ember.left, top: "70%", animationDelay: ember.delay }}
        />
      ))}
      {LEAVES.slice(0, 3).map((leaf) => (
        <span
          key={leaf.key}
          class={styles.leaf}
          style={{ left: leaf.left, animationDelay: leaf.delay, animationDuration: leaf.duration }}
        >
          <MapleLeaf class={styles.leafArt} />
        </span>
      ))}
    </div>
  );
};
