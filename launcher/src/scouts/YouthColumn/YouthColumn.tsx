import { Plus } from "lucide-preact";

import type { Translate } from "../../shared/i18n/createTranslations";
import { Icon } from "../../shared/icons/Icon/Icon";
import { AdventureTile } from "../AdventureTile/AdventureTile";
import type { YouthColumnModel } from "../progress";
import { ProgressRing } from "../ProgressRing/ProgressRing";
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
      <div class={styles.header}>
        <div class={styles.rankBadge}>
          <ProgressRing id={"rank-" + column.youthId} percent={column.percentCompleted} size={150} stroke={10} />
          <span class={styles.rankMark}>
            <RankMark rankId={column.rankId} />
          </span>
          <span class={styles.percent}>{String(Math.round(column.percentCompleted * 100)) + "%"}</span>
        </div>
        <div class={styles.identity}>
          <h2 class={styles.name}>{column.firstName}</h2>
          <p class={styles.rank}>{column.rankName}</p>
          <p class={styles.stat}>
            {t("scouts.rankLine", {
              done: column.requiredDone,
              earned: column.electiveDone,
              electives: column.electiveRequired,
              total: column.required.length,
            })}
          </p>
        </div>
        <div
          class={styles.add + (selected === column.allKey ? " " + styles.addFocused : "")}
          role="button"
          aria-label={t("scouts.addElective")}
          data-add-elective={column.youthId}
          data-focused={selected === column.allKey ? "true" : undefined}
          onClick={() => onActivate(column.allKey)}
        >
          <Icon icon={Plus} />
        </div>
      </div>
      <div class={styles.label}>
        <h3>{t("scouts.required")}</h3>
        <span class={styles.pill}>
          {t("scouts.requiredRatio", { done: column.requiredDone, total: column.required.length })}
        </span>
      </div>
      <div class={styles.grid}>
        {column.required.map((item) => (
          <AdventureTile key={item.key} item={item} selected={selected === item.key} t={t} onActivate={onActivate} />
        ))}
      </div>
      <div class={styles.label}>
        <h3>{t("scouts.electives")}</h3>
        <span class={styles.pill}>
          {t("scouts.electivePick", {
            earned: column.electiveDone,
            picked: column.pinnedCount,
            required: column.electiveRequired,
          })}
        </span>
      </div>
      <div class={styles.grid}>
        {column.pinned.map((item) => (
          <AdventureTile key={item.key} item={item} selected={selected === item.key} t={t} onActivate={onActivate} />
        ))}
      </div>
    </div>
  </section>
);
