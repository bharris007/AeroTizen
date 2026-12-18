import type { Translate } from "../../shared/i18n/createTranslations";
import type { YouthTrail } from "../trail";
import { TrailScene } from "../TrailScene/TrailScene";

import styles from "./TrailBoard.module.css";

export const TrailBoard = ({
  focusedKey,
  onActivate,
  t,
  trails,
}: {
  focusedKey: string;
  onActivate(key: string): void;
  t: Translate;
  trails: readonly YouthTrail[];
}) => (
  <div class={styles.board} data-trail-board>
    {trails.map((trail) => {
      const active = trail.waypoints.some((waypoint) => waypoint.key === focusedKey);
      return (
        <section
          key={trail.youthId}
          class={styles.pane + (active ? " " + styles.paneActive : "")}
          aria-label={trail.firstName}
          data-youth={trail.youthId}
          data-active={active ? "true" : "false"}
        >
          <TrailScene focusedKey={focusedKey} onActivate={onActivate} t={t} trail={trail} variant="pane" />
        </section>
      );
    })}
  </div>
);
