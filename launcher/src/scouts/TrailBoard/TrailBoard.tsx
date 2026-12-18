import type { Translate } from "../../shared/i18n/createTranslations";
import { trailPaneKey } from "../navigation";
import type { YouthTrail } from "../trail";
import { TrailScene } from "../TrailScene/TrailScene";

import styles from "./TrailBoard.module.css";

export const TrailBoard = ({
  focusedKey,
  focusedYouthId,
  onActivate,
  t,
  trails,
}: {
  focusedKey: string | null;
  focusedYouthId: string | null;
  onActivate(key: string): void;
  t: Translate;
  trails: readonly YouthTrail[];
}) => (
  <div class={styles.board} data-trail-board>
    {trails.map((trail) => {
      const focused = trail.youthId === focusedYouthId;
      return (
        <section
          key={trail.youthId}
          class={styles.pane}
          aria-label={trail.firstName}
          data-focused={focused ? "true" : undefined}
          data-trail-pane={trail.youthId}
          data-youth={trail.youthId}
          onClick={(event) => {
            const target = event.target;
            if (target instanceof Element && target.closest("[data-trail-waypoint]")) {
              return;
            }
            onActivate(trailPaneKey(trail.youthId));
          }}
        >
          <TrailScene focusedKey={focusedKey} onActivate={onActivate} t={t} trail={trail} variant="pane" />
        </section>
      );
    })}
  </div>
);
