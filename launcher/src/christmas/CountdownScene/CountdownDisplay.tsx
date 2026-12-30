import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";
import { padCountdownUnit } from "../christmasCountdown";
import { COUNTDOWN_EVENT_COPY } from "../countdownEvents";
import { Flourish } from "../Flourish";

import styles from "./CountdownScene.module.css";
import { SantaHat } from "./SantaHat";

const UNITS = [
  { unit: "days", label: "countdown.days" },
  { unit: "hours", label: "countdown.hours" },
  { unit: "minutes", label: "countdown.minutes" },
] as const;

export const CountdownDisplay = ({
  class: className,
  countdown,
  translate,
}: {
  class?: string;
  countdown: Extract<CountdownSnapshot, { kind: "countdown" }>;
  translate: Translate;
}) => {
  const copy = COUNTDOWN_EVENT_COPY[countdown.eventId];
  const festive = countdown.eventId === "christmas";
  return (
    <div class={className ? styles.countdown + " " + className : styles.countdown}>
      <p class={styles.kicker}>{translate(copy.title)}</p>
      {festive ? <Flourish class={styles.flourish} /> : <span class={styles.rule} />}
      <div class={styles.units}>
        {UNITS.map(({ unit, label }) => {
          const value = countdown[unit];
          return (
            <div key={unit} class={styles.unit} data-christmas-unit={unit}>
              <span class={styles.numeral}>
                <span key={value} class={styles.value}>
                  {unit === "days" ? String(value) : padCountdownUnit(value)}
                </span>
                {festive && unit === "days" && <SantaHat class={styles.hatOnDays} />}
              </span>
              <span class={styles.label}>{translate(label)}</span>
            </div>
          );
        })}
      </div>
      <p class={styles.subtitle}>{translate(copy.until)}</p>
    </div>
  );
};
