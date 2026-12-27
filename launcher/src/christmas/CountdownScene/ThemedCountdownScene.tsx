import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";

import { Celebration } from "./Celebration";
import { CountdownDisplay } from "./CountdownDisplay";
import { CountdownMotif } from "./CountdownMotif";
import styles from "./ThemedCountdownScene.module.css";

// Fast full-screen scenes for the year-round events that are not Christmas.
export const ThemedCountdownScene = ({
  countdown,
  translate,
}: {
  countdown: CountdownSnapshot;
  translate: Translate;
}) => (
  <div class={styles.scene} data-christmas-countdown={countdown.kind} data-countdown-event={countdown.eventId}>
    <CountdownMotif eventId={countdown.eventId} />
    {countdown.kind === "celebration" ? (
      <Celebration eventId={countdown.eventId} translate={translate} />
    ) : (
      <CountdownDisplay countdown={countdown} translate={translate} />
    )}
  </div>
);
