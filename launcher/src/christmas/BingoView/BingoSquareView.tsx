import type { Translate } from "../../shared/i18n/createTranslations";
import { BingoBurst } from "../BingoBurst/BingoBurst";
import type { BingoSquare } from "../bingoCard";

import { BingoStamp } from "./BingoStamp";
import styles from "./BingoView.module.css";
import { FreeStar } from "./FreeStar";
import { YouTubeBadge } from "./YouTubeBadge";

interface Props {
  bursts: readonly number[];
  checked: boolean;
  focused: boolean;
  glowing: boolean;
  square: BingoSquare;
  /** Set while a new line's gold sweep passes through this square. */
  sweepDelayMs: number | undefined;
  translate: Translate;
}

export const BingoSquareView = ({ bursts, checked, focused, glowing, square, sweepDelayMs, translate }: Props) => {
  const free = square.kind === "free";
  return (
    <div
      class={styles.square}
      role="checkbox"
      aria-checked={checked}
      aria-label={free ? translate("christmas.bingoFree") : square.lines.join(" ")}
      data-bingo-square={square.kind}
      data-checked={checked}
      data-focused={focused}
      data-glowing={glowing}
      data-fresh={bursts.length > 0}
      data-sweep={sweepDelayMs !== undefined}
      style={sweepDelayMs === undefined ? undefined : { "--bingo-sweep-delay": sweepDelayMs + "ms" }}
    >
      <span class={styles.face}>
        {glowing && <span class={styles.glow} />}
        {sweepDelayMs !== undefined && <span class={styles.shine} />}
        {free ? (
          <>
            <FreeStar />
            <span class={styles.free}>{translate("christmas.bingoFree")}</span>
          </>
        ) : (
          <>
            <span class={styles.emoji} aria-hidden="true">
              {square.emoji}
            </span>
            <span class={styles.name}>
              {square.lines.map((line) => (
                <span key={line} class={styles.line}>
                  {line}
                </span>
              ))}
            </span>
            {square.kind === "video" && <YouTubeBadge />}
          </>
        )}
      </span>
      {checked && !free && <BingoStamp />}
      {bursts.map((id) => (
        <BingoBurst key={id} />
      ))}
    </div>
  );
};
