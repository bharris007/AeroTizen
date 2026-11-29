import type { Translate } from "../../shared/i18n/createTranslations";
import { AdventureTile } from "../AdventureTile/AdventureTile";
import type { AdventureItem } from "../progress";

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
}) => (
  <section class={styles.board} aria-label={t("scouts.allElectives")}>
    <div class={styles.heading}>
      <h2 class={styles.name}>{name}</h2>
      <p class={styles.kicker}>{t("scouts.allElectives")}</p>
      <p class={styles.hint}>{t("scouts.pinHint")}</p>
    </div>
    <div class={styles.grid}>
      {items.map((item) => (
        <div class={styles.slot} key={item.key}>
          <AdventureTile item={item} selected={selected === item.key} showPin onActivate={onActivate} />
        </div>
      ))}
    </div>
  </section>
);
