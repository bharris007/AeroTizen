import type { Translate } from "../../shared/i18n/createTranslations";
import { AdventureTile } from "../AdventureTile/AdventureTile";
import type { YouthColumnModel } from "../progress";
import { RankMark } from "../RankMark/RankMark";

import styles from "./YouthColumn.module.css";

export const YouthColumn = ({
  column,
  onActivate,
  selected,
  t,
}: {
  column: YouthColumnModel;
  onActivate(key: string): void;
  selected: string;
  t: Translate;
}) => (
  <section class={styles.column} data-youth={column.youthId} aria-label={column.firstName}>
    <div class={styles.card}>
      <div class={styles.identity}>
        <RankMark rankId={column.rankId} />
        <div class={styles.identityText}>
          <h2 class={styles.name}>{column.firstName}</h2>
          <p class={styles.rank}>{column.rankName}</p>
        </div>
        <p class={styles.percent}>{String(Math.round(column.percentCompleted * 100)) + "%"}</p>
      </div>
      <div class={styles.track} aria-hidden="true">
        <div class={styles.fill} style={{ width: String(Math.round(column.percentCompleted * 100)) + "%" }} />
      </div>
      <h3 class={styles.heading}>{t("scouts.required")}</h3>
      <div class={styles.tiles}>
        {column.required.map((item) => (
          <div class={styles.slot} key={item.key}>
            <AdventureTile item={item} selected={selected === item.key} onActivate={onActivate} />
          </div>
        ))}
      </div>
      <div class={styles.headingRow}>
        <h3 class={styles.heading}>{t("scouts.electives")}</h3>
        <span class={styles.badge}>
          {t("scouts.electiveCount", { done: column.electiveDone, required: column.electiveRequired })}
        </span>
      </div>
      {column.pinned.length === 0 ? (
        <p class={styles.empty}>{t("scouts.nonePinned")}</p>
      ) : (
        <div class={styles.tiles}>
          {column.pinned.map((item) => (
            <div class={styles.slot} key={item.key}>
              <AdventureTile item={item} selected={selected === item.key} onActivate={onActivate} />
            </div>
          ))}
        </div>
      )}
      <div
        class={styles.all}
        role="button"
        data-focused={selected === column.allKey ? "true" : undefined}
        onClick={() => onActivate(column.allKey)}
      >
        {t("scouts.allElectives")}
      </div>
    </div>
  </section>
);
