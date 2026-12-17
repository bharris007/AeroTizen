import { FamilyCalendarFull } from "../../home/components/FamilyCalendarFull/FamilyCalendarFull";
import { useStore } from "../../shared/hooks/useStore";

import type { ScreensaverRuntime } from "./ScreensaverPanel";

// Three days from today: wide enough to see the week's plans, with columns still easy to read from the couch.
export const SCREENSAVER_CALENDAR_SPAN = 3;

export const CalendarPanel = ({ runtime }: { runtime: ScreensaverRuntime }) => {
  const forecast = useStore(runtime.familyForecast);
  const { events } = useStore(runtime.familyCalendar);
  const now = useStore(runtime.clock);
  const settings = useStore(runtime.settings);
  return (
    <FamilyCalendarFull
      env={null}
      events={events}
      now={now}
      span={SCREENSAVER_CALENDAR_SPAN}
      start={0}
      timeFormat={settings.timeFormat}
      timeZone={forecast.timeZone}
    />
  );
};
