import { ListChecks, Sparkles } from "lucide-preact";

import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import { Icon } from "../../shared/icons/Icon/Icon";
import type { Store } from "../../shared/state/createStore";
import { BingoView } from "../BingoView/BingoView";
import { getChristmasCountdown } from "../christmasCountdown";
import { CountdownScene } from "../CountdownScene/CountdownScene";
import type { ChristmasState } from "../createChristmasControls";

import styles from "./ChristmasView.module.css";

export const ChristmasView = ({ state, translate }: { state: Store<ChristmasState>; translate: Translate }) => {
  const { bingo, bingoButtonFocused, now, open } = useStore(state);
  if (!open) {
    return null;
  }
  return (
    <div id="christmas-mode" class={styles.christmas} role="dialog" aria-label={translate("christmas.mode")}>
      {bingo ? (
        <BingoView bingo={bingo} translate={translate} />
      ) : (
        <>
          <div class={styles.stage}>
            <CountdownScene countdown={getChristmasCountdown(new Date(now))} translate={translate} />
          </div>
          <div class={styles.chrome}>
            <div class={styles.brand}>
              <Icon icon={Sparkles} />
              <span>{translate("christmas.mode")}</span>
            </div>
          </div>
          <div
            class={styles.bingoButton}
            role="button"
            aria-label={translate("christmas.bingo")}
            data-christmas-bingo-button
            data-focused={bingoButtonFocused}
          >
            <Icon icon={ListChecks} />
          </div>
          {bingoButtonFocused && (
            <span class={styles.bingoLabel} aria-hidden="true">
              {translate("christmas.bingo")}
            </span>
          )}
        </>
      )}
    </div>
  );
};
