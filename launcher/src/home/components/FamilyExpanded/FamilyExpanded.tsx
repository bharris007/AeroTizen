import { CloudSun, Radar } from "lucide-preact";
import { useLayoutEffect, useRef } from "preact/hooks";

import type { TemperatureUnit, TimeFormat } from "../../../contracts/preferences";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import type { HomeEnvironment } from "../../types";
import { FamilyCalendarFull } from "../FamilyCalendarFull/FamilyCalendarFull";
import { FamilyRadarFull } from "../FamilyRadarFull/FamilyRadarFull";
import { FamilyWeatherFull } from "../FamilyWeatherFull/FamilyWeatherFull";

import styles from "./FamilyExpanded.module.css";

// The Family pane opened full screen over the whole launcher. Back closes it.
export const FamilyExpanded = ({
  env,
  timeFormat,
  unit,
}: {
  env: HomeEnvironment;
  timeFormat: TimeFormat;
  unit: TemperatureUnit;
}) => {
  const { t } = useTranslation();
  const expanded = useStoreSelector(env.state, (state) =>
    state.page === "family" && state.active ? state.expanded : null,
  );
  const forecast = useStore(env.runtime.familyForecast);
  const now = useStore(env.status.time);
  const { events } = useStore(env.runtime.familyCalendar);
  const span = useStoreSelector(env.state, (state) => state.calendarSpan);
  const start = useStoreSelector(env.state, (state) => state.calendarStart);
  const focus = useStoreSelector(env.state, (state) => state.calendarFocus);
  const weatherRadar = useStoreSelector(env.state, (state) => state.weatherRadar);
  const weatherFocus = useStoreSelector(env.state, (state) => state.weatherFocus);
  const overlayRef = useRef<HTMLDivElement>(null);
  // Tizen's older Chromium can leave a leftover FamilyRadarFull in the overlay
  // after live is toggled or reopened; keep only the current copy.
  useLayoutEffect(() => {
    if (expanded !== "weather") {
      document.querySelectorAll("[data-family-overlay='weather']").forEach((node) => {
        node.remove();
      });
      return;
    }
    const root = overlayRef.current;
    if (!root) {
      return;
    }
    const copies = root.querySelectorAll("[data-family-expanded='radar']");
    copies.forEach((node, index) => {
      if (index < copies.length - 1) {
        node.remove();
      }
    });
  });
  if (!expanded) {
    return null;
  }
  const weather = weatherRadar ? (
    <FamilyRadarFull key="live-radar" env={env} focus={weatherFocus} forecast={forecast} timeFormat={timeFormat} />
  ) : (
    <FamilyWeatherFull forecast={forecast} now={now} timeFormat={timeFormat} unit={unit} />
  );
  return (
    <div ref={overlayRef} class={styles.overlay} data-family-overlay={expanded} role="dialog" aria-modal="true">
      {expanded === "weather" ? weather : null}
      {expanded === "calendar" ? (
        <FamilyCalendarFull
          env={env}
          events={events}
          focus={focus}
          now={now}
          span={span}
          start={start}
          timeFormat={timeFormat}
          timeZone={forecast.timeZone}
        />
      ) : null}
      {expanded === "weather" ? (
        <button
          type="button"
          class={styles.radarToggle}
          tabIndex={-1}
          aria-label={t(weatherRadar ? "family.showForecast" : "family.showRadar")}
          data-family-radar-toggle={weatherRadar ? "forecast" : "radar"}
          data-focused={weatherFocus === "radar" ? "true" : undefined}
          onClick={() => env.toggleWeatherRadar()}
        >
          <Icon icon={weatherRadar ? CloudSun : Radar} size={36} />
        </button>
      ) : null}
    </div>
  );
};
