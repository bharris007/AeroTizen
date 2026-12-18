import { vi } from "vitest";

import type { FamilyCalendarSnapshot } from "../../contracts/familyCalendar";
import type { FamilyForecastSnapshot } from "../../contracts/familyForecast";
import type { ScoutsClient, ScoutsClientSnapshot } from "../../scouts/createScoutsClient";
import { createStore } from "../../shared/state/createStore";
import type { ScreensaverEnvironment } from "../ScreensaverPanel/ScreensaverPanel";

const named = (name: string) => name;

// Chicago is UTC-6 on 15 January 2026, a Thursday.
export const NOON = Date.UTC(2026, 0, 15, 18, 30);
const forecast: FamilyForecastSnapshot = {
  code: 61,
  conditions: { feelsLike: 66.6, humidity: 81, windSpeed: 12.4 },
  days: [{ code: 61, high: 75, low: 51, precipitation: 70, weekday: 4 }],
  high: 75,
  hours: [{ code: 61, hour: 12, precipitation: 60, temperature: 70 }],
  latitude: 35.9251,
  locationLabel: "Franklin, TN",
  longitude: -86.8689,
  low: 51,
  status: "ready",
  sunriseMinute: 7 * 60 + 5,
  sunsetMinute: 17 * 60 + 2,
  temperature: 72.4,
  timeZone: "America/Chicago",
};
const calendar: FamilyCalendarSnapshot = {
  events: [
    {
      allDay: false,
      calendarId: "family",
      color: "#33b679",
      end: Date.UTC(2026, 0, 15, 16),
      id: "a",
      start: Date.UTC(2026, 0, 15, 15),
      title: named("Dentist"),
    },
  ],
  pairing: { code: "", expiresAt: 0, state: "idle", url: "" },
  statuses: {},
  syncing: false,
};

export const createScreensaverEnvironment = () => {
  const radarMap = {
    ...createStore({ frames: [], generated: 0, host: "", status: "loading" as const }),
    dispose() {},
    watch: vi.fn(() => () => undefined),
  };
  const snapshot: ScoutsClientSnapshot = {
    apiBaseUrl: "",
    offline: false,
    pins: { schemaVersion: 1, youth: [] },
    pinsToken: "",
    progress: { schemaVersion: 1, syncStatus: "seed", syncedAt: null, youth: [] },
  };
  const scouts = {
    ...createStore(snapshot),
    dispose() {},
    refresh: vi.fn(() => Promise.resolve()),
    setEndpoint() {},
    togglePin() {},
  } satisfies ScoutsClient;
  const env: ScreensaverEnvironment = {
    runtime: {
      clock: createStore(NOON),
      familyCalendar: createStore(calendar),
      familyForecast: createStore(forecast),
      radarMap,
      settings: createStore({ radarView: null, tempUnit: "F", timeFormat: "12" }),
    } as unknown as ScreensaverEnvironment["runtime"],
    scouts,
    translate: (key) => key,
    translations: undefined as unknown as ScreensaverEnvironment["translations"],
  };
  return { env, radarMap, scouts };
};
