import type { Translate } from "../../shared/i18n/createTranslations";

import styles from "./BingoCelebration.module.css";

// A one-shot celebration: its owner removes it when the flood has faded.
export const BingoCelebration = ({ full, translate }: { full: boolean; translate: Translate }) => (
  <div class={full ? styles.finale : styles.line} data-bingo-celebration={full ? "full" : "line"} aria-live="polite">
    <span class={styles.flood} aria-hidden="true" />
    <div class={styles.banner}>
      <p class={styles.win}>{translate("christmas.bingoWin")}</p>
      {full && <p class={styles.full}>{translate("christmas.bingoFull")}</p>}
    </div>
  </div>
);
