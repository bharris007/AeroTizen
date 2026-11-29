import { Check, Pin } from "lucide-preact";

import type { Translate } from "../../shared/i18n/createTranslations";
import { Icon } from "../../shared/icons/Icon/Icon";
import type { AdventureItem } from "../progress";
import { ProgressRing } from "../ProgressRing/ProgressRing";

import styles from "./AdventureTile.module.css";

const finished = (item: AdventureItem) => item.status === "Awarded" || item.status === "Completed";

export const AdventureTile = ({
  item,
  onActivate,
  selected,
  showPin = false,
  t,
}: {
  item: AdventureItem;
  onActivate(key: string): void;
  selected: boolean;
  showPin?: boolean;
  t: Translate;
}) => {
  const idle = item.percentCompleted <= 0 && !finished(item);
  const percent = String(Math.round(item.percentCompleted * 100));
  return (
    <div
      class={styles.tile + (idle ? " " + styles.idle : "") + (selected ? " " + styles.focused : "")}
      role="button"
      aria-label={item.name}
      data-adventure={item.adventureId}
      data-focused={selected ? "true" : undefined}
      data-idle={idle ? "true" : undefined}
      onClick={() => onActivate(item.key)}
    >
      <span class={styles.badge}>
        <ProgressRing id={"adv-" + item.adventureId} percent={item.percentCompleted} size={72} stroke={5} />
        <span class={styles.face}>
          {item.imageUrl ? (
            <img src={item.imageUrl} alt="" />
          ) : (
            <span class={styles.letter}>{item.name.slice(0, 1)}</span>
          )}
        </span>
        {showPin && item.pinned ? (
          <span class={styles.pin} data-pinned="true" aria-hidden="true">
            <Icon icon={Pin} />
          </span>
        ) : null}
      </span>
      <span class={styles.name}>{item.name}</span>
      {finished(item) ? (
        <span class={styles.check} aria-hidden="true">
          <Icon icon={Check} />
        </span>
      ) : (
        <span class={styles.percent}>{idle ? t("scouts.toDo") : percent + "%"}</span>
      )}
    </div>
  );
};
