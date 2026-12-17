import type { ScreensaverPanelId } from "../../../contracts/preferences";
import {
  SCREENSAVER_IDLE_CHOICES_MINUTES,
  SCREENSAVER_OFF_MINUTES,
  SCREENSAVER_PANELS,
} from "../../../screensaver/screensaverSettings";
import type { MessageKey } from "../../../shared/i18n/catalogues";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { ChoiceOption } from "../../components/ChoiceOption/ChoiceOption";
import { ControlGroup } from "../../components/ControlGroup/ControlGroup";
import { SettingsField } from "../../components/SettingsField/SettingsField";
import { SettingsHint } from "../../components/SettingsHint/SettingsHint";
import { SettingsToggle } from "../../components/SettingsToggle/SettingsToggle";
import type { SettingsSectionProps } from "../../types";

const PANEL_LABELS: Readonly<Record<ScreensaverPanelId, MessageKey>> = {
  calendar: "screensaver.panel.calendar",
  christmas: "screensaver.panel.christmas",
  radar: "screensaver.panel.radar",
  scouts: "screensaver.panel.scouts",
  weather: "screensaver.panel.weather",
};
const MINUTES_PER_HOUR = 60;

export const ScreensaverSettings = ({ settings, actions }: SettingsSectionProps) => {
  const { t } = useTranslation();
  const noPanels = settings.screensaverPanels.length === 0;
  const describeIdle = (minutes: number) => {
    if (minutes === SCREENSAVER_OFF_MINUTES) {
      return t("screensaver.off");
    }
    return minutes === MINUTES_PER_HOUR ? t("screensaver.oneHour") : t("screensaver.minutes", { minutes });
  };
  return (
    <>
      <SettingsField title={t("screensaver.startAfter")} description={t("screensaver.startAfterHint")} topAligned>
        <ControlGroup id="screensaver-idle" label={t("screensaver.startAfter")}>
          {SCREENSAVER_IDLE_CHOICES_MINUTES.map((minutes) => (
            <ChoiceOption
              key={minutes}
              id={"screensaver-idle:" + minutes}
              selected={settings.screensaverIdleMinutes === minutes}
              onSelect={() => actions.setScreensaverIdleMinutes(minutes)}
            >
              {describeIdle(minutes)}
            </ChoiceOption>
          ))}
        </ControlGroup>
      </SettingsField>
      <SettingsHint role="status">
        {settings.screensaverIdleMinutes === SCREENSAVER_OFF_MINUTES || noPanels
          ? t("screensaver.disabled")
          : t("screensaver.intro")}
      </SettingsHint>
      {SCREENSAVER_PANELS.map((panel) => (
        <SettingsField key={panel} title={t(PANEL_LABELS[panel])}>
          <SettingsToggle
            focusKey={"screensaver-panel:" + panel}
            label={t(PANEL_LABELS[panel])}
            checked={settings.screensaverPanels.includes(panel)}
            onChange={(enabled) => actions.setScreensaverPanel(panel, enabled)}
          />
        </SettingsField>
      ))}
    </>
  );
};
