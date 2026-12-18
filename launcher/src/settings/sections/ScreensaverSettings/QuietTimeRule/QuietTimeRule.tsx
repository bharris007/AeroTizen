import type { QuietTime, QuietTimeDays, TimeFormat } from "../../../../contracts/preferences";
import type { MessageKey } from "../../../../shared/i18n/catalogues";
import type { Translate } from "../../../../shared/i18n/createTranslations";
import { useTranslation } from "../../../../shared/i18n/useTranslation";
import { ChoiceOption } from "../../../components/ChoiceOption/ChoiceOption";
import { ControlGroup } from "../../../components/ControlGroup/ControlGroup";
import { SettingsField } from "../../../components/SettingsField/SettingsField";
import { SettingsToggle } from "../../../components/SettingsToggle/SettingsToggle";
import type { SettingsActions } from "../../../types";
import { QuietTimeHour } from "../QuietTimeHour/QuietTimeHour";

import styles from "./QuietTimeRule.module.css";

const DAY_LABELS: Readonly<Record<QuietTimeDays, MessageKey>> = {
  everyday: "screensaver.quietTime.everyday",
  weekdays: "screensaver.quietTime.weekdays",
  weekends: "screensaver.quietTime.weekends",
};

const formatQuietHour = (hour: number, format: TimeFormat, t: Translate) => {
  if (format === "24") {
    const padded = hour < 10 ? "0" + hour : String(hour);
    return t("screensaver.quietTime.hour24", { hour: padded });
  }
  const onClock = hour % 12 || 12;
  return t(hour < 12 ? "screensaver.quietTime.hourAm" : "screensaver.quietTime.hourPm", { hour: onClock });
};

interface Props {
  actions: Pick<
    SettingsActions,
    "cycleQuietTimeDays" | "removeQuietTime" | "setQuietTimeEnabled" | "stepQuietTimeHour"
  >;
  rule: QuietTime;
  timeFormat: TimeFormat;
}

export const QuietTimeRule = ({ actions, rule, timeFormat }: Props) => {
  const { t } = useTranslation();
  const days = t(DAY_LABELS[rule.days]);
  const start = formatQuietHour(rule.startHour, timeFormat, t);
  const end = formatQuietHour(rule.endHour, timeFormat, t);
  const summary = t("screensaver.quietTime.summary", { days, end, start });
  return (
    <SettingsField title={summary} topAligned>
      <div class={styles.rule}>
        <ControlGroup id={"quiet-time:" + rule.id} label={summary}>
          <SettingsToggle
            focusKey={"quiet-time:" + rule.id + ":enabled"}
            label={summary}
            checked={rule.enabled}
            onChange={(enabled) => actions.setQuietTimeEnabled(rule.id, enabled)}
          />
          <ChoiceOption
            id={"quiet-time:" + rule.id + ":days"}
            fill
            ariaLabel={t("screensaver.quietTime.days", { days })}
            onSelect={() => actions.cycleQuietTimeDays(rule.id)}
          >
            {days}
          </ChoiceOption>
          <ChoiceOption
            id={"quiet-time:" + rule.id + ":remove"}
            fill
            ariaLabel={t("screensaver.quietTime.removeNamed", { summary })}
            onSelect={() => actions.removeQuietTime(rule.id)}
          >
            {t("screensaver.quietTime.remove")}
          </ChoiceOption>
        </ControlGroup>
        <div class={styles.hours}>
          <QuietTimeHour
            focusKey={"quiet-time:" + rule.id + ":start"}
            hour={rule.startHour}
            label={t("screensaver.quietTime.start")}
            valueLabel={start}
            onStep={(direction) => actions.stepQuietTimeHour(rule.id, "startHour", direction)}
          />
          <QuietTimeHour
            focusKey={"quiet-time:" + rule.id + ":end"}
            hour={rule.endHour}
            label={t("screensaver.quietTime.end")}
            valueLabel={end}
            onStep={(direction) => actions.stepQuietTimeHour(rule.id, "endHour", direction)}
          />
        </div>
      </div>
    </SettingsField>
  );
};
