import type { LauncherRuntime } from "../../platform/tizen/launcherRuntime";
import type { ScoutsClient } from "../../scouts/createScoutsClient";
import type { Translations } from "../../shared/i18n/createTranslations";
import type { Translate } from "../../shared/i18n/createTranslations";
import { scoutsSlideIndex, type ScreensaverPanel as PanelName } from "../createScreensaverControls";

import { CalendarPanel } from "./CalendarPanel";
import { ChristmasPanel } from "./ChristmasPanel";
import { RadarPanel } from "./RadarPanel/RadarPanel";
import { ScoutsPanel } from "./ScoutsPanel";
import { WeatherPanel } from "./WeatherPanel";

// What the panels read. Every one reuses a store the launcher already keeps fresh.
export type ScreensaverRuntime = Pick<
  LauncherRuntime,
  "clock" | "familyCalendar" | "familyForecast" | "radarMap" | "settings"
>;

export interface ScreensaverEnvironment {
  readonly runtime: ScreensaverRuntime;
  readonly scouts: ScoutsClient;
  readonly translate: Translate;
  readonly translations: Translations;
}

export const ScreensaverPanel = ({ environment, panel }: { environment: ScreensaverEnvironment; panel: PanelName }) => {
  const scoutsIndex = scoutsSlideIndex(panel);
  if (scoutsIndex !== null) {
    return <ScoutsPanel client={environment.scouts} translate={environment.translate} youthIndex={scoutsIndex} />;
  }
  switch (panel) {
    case "weather":
      return <WeatherPanel runtime={environment.runtime} />;
    case "calendar":
      return <CalendarPanel runtime={environment.runtime} />;
    case "christmas":
      return <ChristmasPanel runtime={environment.runtime} translate={environment.translate} />;
    case "radar":
      return <RadarPanel runtime={environment.runtime} />;
    default:
      return null;
  }
};
