import type { ScreensaverPanelId } from "../../../contracts/preferences";
import { GAMES } from "../../../games/gameCatalog";
import { SHOW_GAMES_TAB } from "../../../games/showGamesTab";
import { MAX_QUIET_TIMES } from "../../../screensaver/quietTime";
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
import { SettingsSection } from "../../components/SettingsSection/SettingsSection";
import { SettingsToggle } from "../../components/SettingsToggle/SettingsToggle";
import type { SettingsSectionProps } from "../../types";

import { QuietTimeRule } from "./QuietTimeRule/QuietTimeRule";

const PANEL_LABELS: Readonly<Record<ScreensaverPanelId, MessageKey>> = {
  calendar: "screensaver.panel.calendar",
  christmas: "screensaver.panel.christmas",
  radar: "screensaver.panel.radar",
  games: "screensaver.panel.games",
  scouts: "screensaver.panel.scouts",
  weather: "screensaver.panel.weather",
};
const MINUTES_PER_HOUR = 60;

export const ScreensaverSettings = ({ settings, actions }: SettingsSectionProps) => {
  const { t } = useTranslation();
  const gamesOnly = settings.screensaverPanels.length === 1 && settings.screensaverPanels[0] === "games";
  const noPanels = settings.screensaverPanels.length === 0 || (gamesOnly && settings.screensaverGames.length === 0);
  const timeFormat = settings.timeFormat === "24" ? "24" : "12";
  const quietTimeFull = settings.quietTimes.length >= MAX_QUIET_TIMES;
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
      {SCREENSAVER_PANELS.filter((panel) => SHOW_GAMES_TAB || panel !== "games").map((panel) => (
        <SettingsField
          key={panel}
          title={t(PANEL_LABELS[panel])}
          description={panel === "games" ? t("screensaver.panel.gamesHint") : undefined}
        >
          <SettingsToggle
            focusKey={"screensaver-panel:" + panel}
            label={t(PANEL_LABELS[panel])}
            checked={settings.screensaverPanels.includes(panel)}
            onChange={(enabled) => actions.setScreensaverPanel(panel, enabled)}
          />
        </SettingsField>
      ))}
      {SHOW_GAMES_TAB &&
        GAMES.map((game) => (
          <SettingsField key={game.id} title={t(game.titleKey)}>
            <SettingsToggle
              focusKey={"screensaver-game:" + game.id}
              label={t(game.titleKey)}
              checked={settings.screensaverGames.includes(game.id)}
              onChange={(enabled) => actions.setScreensaverGame(game.id, enabled)}
            />
          </SettingsField>
        ))}
      <SettingsSection title={t("screensaver.quietTime.title")} description={t("screensaver.quietTime.hint")}>
        {settings.quietTimes.map((rule) => (
          <QuietTimeRule key={rule.id} actions={actions} rule={rule} timeFormat={timeFormat} />
        ))}
        <SettingsField title={t("screensaver.quietTime.another")}>
          <ControlGroup id="quiet-time-add" label={t("screensaver.quietTime.add")}>
            <ChoiceOption id="quiet-time:add" disabled={quietTimeFull} onSelect={() => actions.addQuietTime()}>
              {t("screensaver.quietTime.add")}
            </ChoiceOption>
          </ControlGroup>
        </SettingsField>
      </SettingsSection>
    </>
  );
};
