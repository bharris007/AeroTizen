import { useLayoutEffect, useRef } from "preact/hooks";

import type { Translate } from "../../shared/i18n/createTranslations";
import { AdventureTile } from "../AdventureTile/AdventureTile";
import type { AdventureItem } from "../progress";
import { revealFocused } from "../revealFocused";

import styles from "./ElectivesBoard.module.css";

export const ElectivesBoard = ({
  items,
  name,
  onActivate,
  selected,
  t,
}: {
  items: readonly AdventureItem[];
  name: string;
  onActivate(key: string): void;
  selected: string;
  t: Translate;
}) => {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = grid.current?.querySelector('[data-focused="true"]');
    if (grid.current && node instanceof HTMLElement) {
      const next = revealFocused(
        grid.current.getBoundingClientRect(),
        node.getBoundingClientRect(),
        grid.current.scrollTop,
        grid.current.scrollLeft,
      );
      grid.current.scrollTop = next.top;
      grid.current.scrollLeft = next.left;
    }
  }, [selected]);
  return (
    <section class={styles.board} aria-label={t("scouts.allElectives")}>
      <div class={styles.heading}>
        <h2 class={styles.name}>{name}</h2>
        <p class={styles.kicker}>{t("scouts.allElectives")}</p>
        <p class={styles.hint}>{t("scouts.pinHint")}</p>
      </div>
      <div class={styles.grid} ref={grid}>
        {items.map((item) => (
          <div class={styles.slot} key={item.key}>
            <AdventureTile item={item} selected={selected === item.key} showPin t={t} onActivate={onActivate} />
          </div>
        ))}
      </div>
    </section>
  );
};
