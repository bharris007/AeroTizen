import type { Store } from "../shared/state/createStore";

import type { CalendarSource } from "./familyCalendar";

export type TimeFormat = "12" | "24";
export type TemperatureUnit = "C" | "F";
export type DateFormat = "compact" | "short" | "long" | "numeric-short" | "numeric" | "iso" | "none";
export type Theme = "classic" | "glass" | "pop" | "frost" | "gloss" | "amethyst" | "mint" | "halo";
// "tv" follows the TV clock. "weather" follows the weather location's time zone.
export type TimeZoneSource = "tv" | "weather";
export type ScreensaverPanelId = "weather" | "calendar" | "christmas" | "scouts" | "radar" | "games";
export type QuietTimeDays = "everyday" | "weekdays" | "weekends";
export interface QuietTime {
  readonly days: QuietTimeDays;
  readonly enabled: boolean;
  readonly endHour: number;
  readonly id: string;
  readonly startHour: number;
}
export interface CustomGradient {
  readonly angle: number;
  readonly end: string;
  readonly start: string;
}
export interface WeatherLocation {
  readonly country_code?: string;
  readonly label?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly name: string;
  readonly timezone?: string;
}
// Full-screen radar camera. placeLatitude/placeLongitude are the weather place it belongs to.
export interface RadarView {
  readonly latitude: number;
  readonly longitude: number;
  readonly placeLatitude: number;
  readonly placeLongitude: number;
  readonly zoom: number;
}
export interface SettingsValues {
  aeroClockStyle: "vertical" | "horizontal" | "minimal" | "bold";
  background: string;
  calendars: CalendarSource[];
  clockLayout: "classic" | "custom";
  continueWatching: boolean;
  continueWatchingApps: string[];
  customColour: string;
  customGradient: CustomGradient;
  dateFormat: DateFormat;
  hdmiKeepVisible: Record<string, boolean>;
  hideDisconnectedHdmi: boolean;
  home: string[];
  homeAppLayout: "grid" | "scroll";
  homeCardColumns: number;
  inputNames: Record<string, string>;
  language: string;
  numerals: "latn" | "arab";
  performanceMode: boolean;
  pinnedHeaderIds: string[];
  pinnedHomeIds: string[];
  quietTimes: QuietTime[];
  radarView: RadarView | null;
  screensaverGames: string[];
  screensaverIdleMinutes: number;
  screensaverPanels: ScreensaverPanelId[];
  showContinueWatchingHeading: boolean;
  showDate: boolean;
  showInputsHeading: boolean;
  showLiveTv: boolean;
  showNetwork: boolean;
  showTime: boolean;
  showWeather: boolean;
  speed: number;
  tempUnit: TemperatureUnit;
  theme: Theme;
  timeFormat: TimeFormat;
  timeZone: TimeZoneSource;
  weatherLocation: WeatherLocation | null;
  weatherPhoto: boolean;
  weatherShowLocation: boolean;
}
export type SettingsSnapshot = Readonly<
  Omit<
    SettingsValues,
    | "calendars"
    | "home"
    | "inputNames"
    | "weatherLocation"
    | "continueWatchingApps"
    | "hdmiKeepVisible"
    | "pinnedHeaderIds"
    | "pinnedHomeIds"
    | "quietTimes"
    | "screensaverGames"
    | "screensaverPanels"
  >
> & {
  readonly calendars: readonly Readonly<CalendarSource>[];
  readonly home: readonly string[];
  readonly homeInitialized: boolean;
  readonly pinnedHeaderIds: readonly string[];
  readonly pinnedHomeIds: readonly string[];
  readonly pinnedHomeInitialized: boolean;
  readonly continueWatchingApps: readonly string[];
  readonly hdmiKeepVisible: Readonly<Record<string, boolean>>;
  readonly inputNames: Readonly<Record<string, string>>;
  readonly quietTimes: readonly Readonly<QuietTime>[];
  readonly screensaverGames: readonly string[];
  readonly screensaverPanels: readonly ScreensaverPanelId[];
  readonly weatherLocation: Readonly<WeatherLocation> | null;
};
export type SettingsPreferences = Omit<SettingsValues, "home" | "pinnedHomeIds"> & {
  home: string[] | null;
  pinnedHomeIds: string[] | null;
};
export type SettingsDefaults = Omit<SettingsPreferences, "tempUnit" | "timeFormat"> & {
  tempUnit: TemperatureUnit | null;
  timeFormat: TimeFormat | null;
};
export interface SettingsStore extends Store<SettingsSnapshot> {
  update(patch: Partial<SettingsPreferences>): void;
}
export interface SettingsService extends SettingsStore {
  dispose(): void;
  load(): void;
}
