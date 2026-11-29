import { CalendarClock, ListChecks } from "lucide-preact";

import type { Translate } from "../../shared/i18n/createTranslations";
import { Icon } from "../../shared/icons/Icon/Icon";
import type { ChristmasScreen } from "../createChristmasControls";

import styles from "./ChristmasViewSwitch.module.css";

const TARGETS = {
  bingo: { icon: ListChecks, label: "christmas.bingo" },
  countdown: { icon: CalendarClock, label: "christmas.countdown" },
} as const;

// One switch in the same top-right spot on both screens, naming the screen it opens.
export const ChristmasViewSwitch = ({
  focused,
  target,
  translate,
}: {
  focused: boolean;
  target: ChristmasScreen;
  translate: Translate;
}) => {
  const { icon, label } = TARGETS[target];
  return (
    <div class={styles.switch} data-christmas-view-switch={target}>
      {focused && (
        <span class={styles.label} aria-hidden="true">
          {translate(label)}
        </span>
      )}
      <span class={styles.button} role="button" aria-label={translate(label)} data-focused={focused}>
        <Icon icon={icon} />
      </span>
    </div>
  );
};
