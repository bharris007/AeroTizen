import { useLayoutEffect } from "preact/hooks";

import type { TimeFormat } from "../../../contracts/preferences";
import { orderedHomePanes } from "../../../services/channels/channelRegistry";
import { enforceSingleRadarMap } from "../../../services/radar/enforceSingleRadarMap";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { HOME_CHRISTMAS_TOUCH } from "../../christmasTouch";
import { todayNumber } from "../../family/calendarEvents";
import { FAMILY_RADAR_KEY } from "../../state/createHomeController";
import type { HomeEnvironment } from "../../types";
import { FamilyCalendar } from "../FamilyCalendar/FamilyCalendar";
import { FamilyDayControl } from "../FamilyDayControl/FamilyDayControl";
import { FamilyRadarCard } from "../FamilyRadarCard/FamilyRadarCard";
import { FamilyRadarControl } from "../FamilyRadarControl/FamilyRadarControl";
import { FamilyWeather } from "../FamilyWeather/FamilyWeather";
import { HomeChristmasHolly } from "../HomeChristmasHolly/HomeChristmasHolly";

import styles from "./FamilyBoard.module.css";

export const FamilyBoard = ({
  env,
  pinnedHomeIds = ["calendar", "weather"],
  shown,
  timeFormat,
}: {
  env: HomeEnvironment;
  pinnedHomeIds?: readonly string[];
  shown: boolean;
  timeFormat: TimeFormat;
}) => {
  const forecast = useStore(env.runtime.familyForecast);
  const { events } = useStore(env.runtime.familyCalendar);
  const now = useStore(env.status.time);
  const dayOffset = useStoreSelector(env.state, (state) => state.calendarDay);
  const weatherRadar = useStoreSelector(env.state, (state) => state.weatherRadar);
  const expanded = useStoreSelector(env.state, (state) => state.expanded);
  const selected = useStoreSelector(env.state, (state) => state.selected);
  const active = useStoreSelector(env.state, (state) => state.active);
  const panes = orderedHomePanes(pinnedHomeIds);
  const showWeather = panes.includes("weather");
  const showCalendar = panes.includes("calendar");
  const radarRevealed = weatherRadar || (active && selected === FAMILY_RADAR_KEY);
  useLayoutEffect(() => {
    if (shown && expanded === null) {
      enforceSingleRadarMap(document.querySelector("[data-radar-chrome='card']"));
    }
  });
  return (
    <div
      class={styles.board}
      hidden={!shown || expanded !== null || panes.length === 0}
      data-family-board
      data-family-board-expanded={expanded || undefined}
      data-home-panes={panes.length}
    >
      {showWeather ? (
        <div class={styles.column} data-family-weather-view={weatherRadar ? "radar" : "forecast"}>
          {/* Unmount the card radar entirely while live full-screen is open so the TV cannot
            show two radar views at once (the leftover card beside or under the overlay). */}
          {expanded !== "weather" && weatherRadar ? (
            <FamilyRadarCard
              cardClass={styles.card}
              enabled={shown}
              env={env}
              forecast={forecast}
              registered={shown}
              timeFormat={timeFormat}
            />
          ) : null}
          {expanded !== "weather" && !weatherRadar ? (
            <FamilyWeather
              cardClass={styles.card}
              env={env}
              forecast={forecast}
              now={now}
              registered={shown}
              timeFormat={timeFormat}
            />
          ) : null}
          {HOME_CHRISTMAS_TOUCH && <HomeChristmasHolly />}
          <div class={styles.radarSlot} data-family-radar-slot data-revealed={radarRevealed ? "true" : undefined}>
            <FamilyRadarControl env={env} radar={weatherRadar} registered={shown} />
          </div>
        </div>
      ) : null}
      {showCalendar ? (
        <div class={styles.column}>
          <FamilyCalendar
            cardClass={styles.card}
            dayOffset={dayOffset}
            env={env}
            events={events}
            now={now}
            registered={shown}
            timeFormat={timeFormat}
            timeZone={forecast.timeZone}
          />
          {HOME_CHRISTMAS_TOUCH && <HomeChristmasHolly clearOfBadge />}
          <FamilyDayControl
            day={todayNumber(now, forecast.timeZone) + dayOffset}
            dayOffset={dayOffset}
            env={env}
            registered={shown}
          />
        </div>
      ) : null}
    </div>
  );
};
