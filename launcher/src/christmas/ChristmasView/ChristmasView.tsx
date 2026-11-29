import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import { BingoView } from "../BingoView/BingoView";
import { getChristmasCountdown } from "../christmasCountdown";
import { ChristmasViewSwitch } from "../ChristmasViewSwitch/ChristmasViewSwitch";
import { CountdownScene } from "../CountdownScene/CountdownScene";
import type { ChristmasState } from "../createChristmasControls";

import styles from "./ChristmasView.module.css";

// Bingo opens first; the heavier countdown scene is only built while it is shown.
export const ChristmasView = ({ state, translate }: { state: Store<ChristmasState>; translate: Translate }) => {
  const { bingo, now, open, screen, switchFocused } = useStore(state);
  if (!open) {
    return null;
  }
  return (
    <div id="christmas-mode" class={styles.christmas} role="dialog" aria-label={translate("christmas.mode")}>
      {screen === "bingo" ? (
        <BingoView bingo={bingo} cardFocused={!switchFocused} translate={translate} />
      ) : (
        <div class={styles.stage}>
          <CountdownScene countdown={getChristmasCountdown(new Date(now))} translate={translate} />
        </div>
      )}
      <ChristmasViewSwitch
        focused={switchFocused}
        target={screen === "bingo" ? "countdown" : "bingo"}
        translate={translate}
      />
    </div>
  );
};
