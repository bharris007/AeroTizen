import { ChevronLeft, ChevronRight } from "lucide-preact";

import { QUIET_TIME_FIRST_HOUR, QUIET_TIME_LAST_HOUR } from "../../../../screensaver/quietTime";
import { useTranslation } from "../../../../shared/i18n/useTranslation";
import { SettingsControl } from "../../../components/SettingsControl/SettingsControl";
import { SliderStepButton } from "../../../components/SettingsSlider/SliderStepButton";
import { useSliderInput } from "../../../components/SettingsSlider/useSliderInput";

import styles from "./QuietTimeHour.module.css";

interface Props {
  focusKey: string;
  hour: number;
  label: string;
  onStep(direction: number): void;
  valueLabel: string;
}

export const QuietTimeHour = ({ focusKey, hour, label, onStep, valueLabel }: Props) => {
  const { t } = useTranslation();
  const adjust = useSliderInput({ focusKey, onAdjust: onStep });
  const accessible = t("screensaver.quietTime.hourLabel", { name: label, time: valueLabel });
  return (
    <SettingsControl
      class={styles.hour}
      focusKey={focusKey}
      role="slider"
      aria-label={accessible}
      aria-valuemax={QUIET_TIME_LAST_HOUR}
      aria-valuemin={QUIET_TIME_FIRST_HOUR}
      aria-valuenow={hour}
      aria-valuetext={valueLabel}
    >
      <SliderStepButton
        direction={-1}
        icon={ChevronLeft}
        label={t("common.decrease", { name: accessible })}
        onAdjust={adjust}
      />
      <span class={styles.value}>
        <span class={styles.name}>{label}</span>
        <span class={styles.time}>{valueLabel}</span>
      </span>
      <SliderStepButton
        direction={1}
        icon={ChevronRight}
        label={t("common.increase", { name: accessible })}
        onAdjust={adjust}
      />
    </SettingsControl>
  );
};
