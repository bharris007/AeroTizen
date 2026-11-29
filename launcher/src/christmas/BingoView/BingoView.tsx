import type { Translate } from "../../shared/i18n/createTranslations";
import { BINGO_LINES, BINGO_SQUARES, isBingoSquareChecked } from "../bingoCard";
import { BingoCelebration } from "../BingoCelebration/BingoCelebration";
import type { BingoState } from "../createChristmasControls";
import { flatMap } from "../flatMap";
import { Flourish } from "../Flourish";
import { createForest, PineForest } from "../PineForest";

import { BingoSquareView } from "./BingoSquareView";
import styles from "./BingoView.module.css";

const SWEEP_STEP_MS = 90;

const FOREST = createForest({
  seed: 5,
  width: 1920,
  height: 260,
  ridgeY: 150,
  waves: [
    { amplitude: 20, period: 820, phase: 0.8 },
    { amplitude: 9, period: 290, phase: 2.1 },
  ],
  treeCount: 64,
  treeHeight: [40, 96],
  fill: "#0b1430",
  snow: "#33456f",
});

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

export const BingoView = ({ bingo, translate }: { bingo: BingoState; translate: Translate }) => {
  const glowing = new Set(
    flatMap(
      BINGO_LINES.filter((line) => bingo.glowing.includes(line.id)),
      (line) => line.cells,
    ),
  );
  const sweeps = sweepDelays(bingo.celebration?.lines ?? []);
  return (
    <div class={styles.bingo} data-christmas-bingo>
      <PineForest forest={FOREST} class={styles.forest} />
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
            focused={bingo.focus === index}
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
