import { Pin } from "lucide-preact";

import { Icon } from "../../shared/icons/Icon/Icon";
import type { AdventureItem } from "../progress";

import styles from "./AdventureTile.module.css";

export const AdventureTile = ({
  item,
  onActivate,
  selected,
  showPin = false,
}: {
  item: AdventureItem;
  onActivate(key: string): void;
  selected: boolean;
  showPin?: boolean;
}) => (
  <div
    class={styles.tile}
    role="button"
    aria-label={item.name}
    aria-pressed={showPin ? item.pinned : undefined}
    data-adventure={item.adventureId}
    data-focused={selected ? "true" : undefined}
    data-pinned={item.pinned ? "true" : undefined}
    onClick={() => onActivate(item.key)}
  >
    <span class={styles.name}>{item.name}</span>
    <span class={styles.percent}>{String(Math.round(item.percentCompleted * 100)) + "%"}</span>
    <span class={styles.track} aria-hidden="true">
      <span class={styles.fill} style={{ width: String(Math.round(item.percentCompleted * 100)) + "%" }} />
    </span>
    {showPin && item.pinned ? <Icon icon={Pin} class={styles.pin} /> : null}
  </div>
);
