import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownEventId } from "../christmasCountdown";
import { COUNTDOWN_EVENT_COPY } from "../countdownEvents";
import { Flourish } from "../Flourish";

import styles from "./CountdownScene.module.css";
import { SantaHat } from "./SantaHat";

const SPARKLES = [
  { key: "s1", left: "14%", top: "30%", delay: "0s" },
  { key: "s2", left: "84%", top: "24%", delay: "-0.9s" },
  { key: "s3", left: "24%", top: "64%", delay: "-1.6s" },
  { key: "s4", left: "76%", top: "62%", delay: "-2.3s" },
  { key: "s5", left: "50%", top: "16%", delay: "-0.5s" },
  { key: "s6", left: "8%", top: "52%", delay: "-2.8s" },
  { key: "s7", left: "92%", top: "46%", delay: "-1.2s" },
] as const;

export const Celebration = ({
  class: className,
  eventId,
  translate,
}: {
  class?: string;
  eventId: CountdownEventId;
  translate: Translate;
}) => {
  const copy = COUNTDOWN_EVENT_COPY[eventId];
  const festive = eventId === "christmas";
  return (
    <div class={className ? styles.celebrate + " " + className : styles.celebrate}>
      <span class={styles.celebrateGlow} />
      {SPARKLES.map((sparkle) => (
        <span
          key={sparkle.key}
          class={styles.sparkle}
          style={{ left: sparkle.left, top: sparkle.top, animationDelay: sparkle.delay }}
        />
      ))}
      <div class={styles.merryLine}>
        <h1 class={styles.merry}>{translate(copy.celebrate)}</h1>
        {festive && <SantaHat class={styles.hatOnTitle} />}
      </div>
      {festive ? <Flourish class={styles.flourish} /> : <span class={styles.rule} />}
      <p class={styles.subtitle}>{translate(copy.detail)}</p>
    </div>
  );
};
