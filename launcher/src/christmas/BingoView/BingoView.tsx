import type { Translate } from "../../shared/i18n/createTranslations";
import { BINGO_LINES, BINGO_SQUARES, isBingoSquareChecked } from "../bingoCard";
import { BingoCelebration } from "../BingoCelebration/BingoCelebration";
import type { BingoState } from "../createChristmasControls";
import { flatMap } from "../flatMap";
import { Flourish } from "../Flourish";

import { BingoSquareView } from "./BingoSquareView";
import styles from "./BingoView.module.css";

const SWEEP_STEP_MS = 90;

// Gold travels along each new line square by square, from the line's first cell.
const sweepDelays = (lineIds: readonly string[]) => {
  const delays = new Map<number, number>();
  BINGO_LINES.filter((line) => lineIds.includes(line.id)).forEach((line) =>
    line.cells.forEach((cell, step) => {
      const delay = step * SWEEP_STEP_MS;
      delays.set(cell, Math.min(delays.get(cell) ?? delay, delay));
    }),
  );
  return delays;
};

export const BingoView = ({
  bingo,
  cardFocused,
  translate,
}: {
  bingo: BingoState;
  cardFocused: boolean;
  translate: Translate;
}) => {
  const glowing = new Set(
    flatMap(
      BINGO_LINES.filter((line) => bingo.glowing.includes(line.id)),
      (line) => line.cells,
    ),
  );
  const sweeps = sweepDelays(bingo.celebration?.lines ?? []);
  return (
    <div class={styles.bingo} data-christmas-bingo>
      <header class={styles.header}>
        <h1 class={styles.title}>{translate("christmas.bingo")}</h1>
        <Flourish class={styles.flourish} />
      </header>
      <div class={styles.card} role="group" aria-label={translate("christmas.bingo")}>
        {BINGO_SQUARES.map((square, index) => (
          <BingoSquareView
            key={index}
            square={square}
            bursts={bingo.bursts.filter((burst) => burst.index === index).map((burst) => burst.id)}
            checked={isBingoSquareChecked(bingo.checked, index)}
            focused={cardFocused && bingo.focus === index}
            glowing={glowing.has(index)}
            sweepDelayMs={sweeps.get(index)}
            translate={translate}
          />
        ))}
      </div>
      {bingo.celebration && (
        <BingoCelebration key={bingo.celebration.id} full={bingo.celebration.full} translate={translate} />
      )}
    </div>
  );
};
