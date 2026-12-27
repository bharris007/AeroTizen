import type { Translate } from "../../shared/i18n/createTranslations";
import type { CountdownSnapshot } from "../christmasCountdown";
import styles from "../ChristmasView/ChristmasView.module.css";
import { CountdownScene } from "../CountdownScene/CountdownScene";

// The countdown scene on its full-screen backdrop, as Christmas Mode and the screensaver both show it.
export const ChristmasCountdownScreen = ({
  countdown,
  translate,
}: {
  countdown: CountdownSnapshot;
  translate: Translate;
}) => (
  <div class={styles.christmas}>
    <div class={styles.stage}>
      <CountdownScene countdown={countdown} translate={translate} />
    </div>
  </div>
);
