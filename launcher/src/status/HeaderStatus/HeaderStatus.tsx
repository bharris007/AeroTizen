import type { ClockService } from "../../contracts/launcher";
import type { SettingsStore } from "../../contracts/preferences";
import type { StatusStores } from "../../contracts/status";
import { useStore } from "../../shared/hooks/useStore";
import { isDateVisible } from "../../shared/time/clockVisibility";
import { Clock } from "../Clock/Clock";
import { useClock } from "../hooks/useClock";
import { useWeather } from "../hooks/useWeather";
import { NetworkStatus } from "../NetworkStatus/NetworkStatus";
import { WeatherStatus } from "../WeatherStatus/WeatherStatus";

import styles from "./HeaderStatus.module.css";

export const HeaderStatus = ({
  settings: store,
  status,
  clock,
}: {
  settings: SettingsStore;
  status: StatusStores;
  clock: ClockService;
}) => {
  const settings = useStore(store);
  const weather = useWeather(status.weather);
  const value = useClock(status.time, clock, settings, settings.timeZone === "weather" ? weather.timeZone : "");
  const layout = settings.clockLayout === "custom" ? settings.aeroClockStyle : "compact";
  const dateShown = layout !== "compact" && isDateVisible(settings);
  return (
    <div class={styles.status} data-header-status data-expanded={layout !== "compact" ? "true" : "false"}>
      <Clock layout={layout} settings={settings} clock={clock} value={value}>
        <WeatherStatus
          layout={layout}
          only={!settings.showTime && !dateShown}
          weather={weather}
          showWeather={settings.showWeather}
        />
      </Clock>
      {/* Status only, never a remote stop: it sits past the clock, away from the focusable shortcuts. */}
      <NetworkStatus status={status} />
    </div>
  );
};
