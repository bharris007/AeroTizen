import { FamilyWeatherFull } from "../../home/components/FamilyWeatherFull/FamilyWeatherFull";
import { useStore } from "../../shared/hooks/useStore";

import type { ScreensaverRuntime } from "./ScreensaverPanel";

export const WeatherPanel = ({ runtime }: { runtime: ScreensaverRuntime }) => {
  const forecast = useStore(runtime.familyForecast);
  const now = useStore(runtime.clock);
  const settings = useStore(runtime.settings);
  return (
    <FamilyWeatherFull
      forecast={forecast}
      now={now}
      passive
      timeFormat={settings.timeFormat}
      unit={settings.tempUnit === "F" ? "F" : "C"}
    />
  );
};
