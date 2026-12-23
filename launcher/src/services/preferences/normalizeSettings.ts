import { normalizeColour } from "../../backgrounds/colours";
import { normalizeGradient } from "../../backgrounds/gradients";
import type { RadarView, SettingsDefaults, SettingsPreferences, WeatherLocation } from "../../contracts/preferences";
import { GAME_IDS } from "../../games/gameCatalog";
import { normalizeQuietTimes } from "../../screensaver/quietTime";
import { SCREENSAVER_IDLE_CHOICES_MINUTES, SCREENSAVER_PANELS } from "../../screensaver/screensaverSettings";
import { normalizeCalendars } from "../calendar/calendarSources";
import { HEADER_PIN_LIMIT, normalizePinnedHomeIds } from "../channels/channelRegistry";
import { clampRadarZoom, RADAR_MAX_ZOOM, RADAR_MIN_ZOOM } from "../radar/radarView";

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const choice = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

const boolean = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const text = (value: unknown, fallback: string) => (typeof value === "string" && value.trim() ? value : fallback);
const ids = (value: unknown, limit = Infinity): string[] =>
  Array.isArray(value)
    ? [
        ...new Set(value.filter((id): id is string => typeof id === "string" && /^[A-Za-z0-9_.-]{1,200}$/.test(id))),
      ].slice(0, limit)
    : [];
const dictionary = <T extends string | boolean>(value: unknown, kind: "string" | "boolean"): Record<string, T> =>
  Object.entries(record(value)).reduce<Record<string, T>>(
    (result, [key, item]) => (typeof item === kind ? { ...result, [key]: item as T } : result),
    {},
  );

const axis = (value: unknown, limit: number) =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit ? value : null;

const radarView = (value: unknown): RadarView | null => {
  const item = record(value);
  const latitude = axis(item.latitude, 90);
  const longitude = axis(item.longitude, 180);
  const placeLatitude = axis(item.placeLatitude, 90);
  const placeLongitude = axis(item.placeLongitude, 180);
  const zoom = item.zoom;
  if (
    latitude === null ||
    longitude === null ||
    placeLatitude === null ||
    placeLongitude === null ||
    typeof zoom !== "number" ||
    !Number.isInteger(zoom) ||
    zoom < RADAR_MIN_ZOOM ||
    zoom > RADAR_MAX_ZOOM
  ) {
    return null;
  }
  return { latitude, longitude, placeLatitude, placeLongitude, zoom: clampRadarZoom(zoom) };
};

const location = (value: unknown): WeatherLocation | null => {
  const item = record(value);
  if (
    typeof item.name !== "string" ||
    !item.name.trim() ||
    typeof item.latitude !== "number" ||
    !Number.isFinite(item.latitude) ||
    Math.abs(item.latitude) > 90 ||
    typeof item.longitude !== "number" ||
    !Number.isFinite(item.longitude) ||
    Math.abs(item.longitude) > 180
  ) {
    return null;
  }
  return {
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    ...(typeof item.label === "string" ? { label: item.label } : {}),
    ...(typeof item.country_code === "string" ? { country_code: item.country_code } : {}),
    ...(typeof item.timezone === "string" && item.timezone ? { timezone: item.timezone } : {}),
  };
};

// Validate current-schema values before publishing a snapshot or writing storage.
export const normalizeSettings = (
  value: unknown,
  defaults: SettingsDefaults,
  locale: { timeFormat(): "12" | "24"; tempUnit(): "C" | "F" },
  speedRange: { MIN: number; MAX: number },
): SettingsPreferences => {
  const saved = record(value);
  const data = { ...defaults, ...saved };
  const columns = data.homeCardColumns;
  const home = data.home;
  const validHome = Array.isArray(home) ? ids(home) : defaults.home;
  return {
    home: home === null ? null : validHome,
    theme: choice(
      data.theme,
      ["classic", "glass", "pop", "frost", "gloss", "amethyst", "mint", "halo"],
      defaults.theme,
    ),
    performanceMode: boolean(data.performanceMode, defaults.performanceMode),
    pinnedHeaderIds: ids(data.pinnedHeaderIds, HEADER_PIN_LIMIT),
    pinnedHomeIds: normalizePinnedHomeIds(data.pinnedHomeIds),
    quietTimes: normalizeQuietTimes(data.quietTimes, defaults.quietTimes),
    radarView: radarView(data.radarView),
    screensaverIdleMinutes: SCREENSAVER_IDLE_CHOICES_MINUTES.includes(data.screensaverIdleMinutes)
      ? data.screensaverIdleMinutes
      : defaults.screensaverIdleMinutes,
    // A saved empty list is a choice (everything off); anything that is not a list falls back to all on.
    screensaverGames: Array.isArray(data.screensaverGames)
      ? GAME_IDS.filter((id) => (data.screensaverGames as unknown[]).includes(id))
      : [...defaults.screensaverGames],
    screensaverPanels: Array.isArray(data.screensaverPanels)
      ? SCREENSAVER_PANELS.filter((panel) => (data.screensaverPanels as unknown[]).includes(panel))
      : [...defaults.screensaverPanels],
    homeCardColumns: typeof columns === "number" && [3, 4, 5].includes(columns) ? columns : defaults.homeCardColumns,
    homeAppLayout: choice(data.homeAppLayout, ["grid", "scroll"], defaults.homeAppLayout),
    background: text(data.background, defaults.background),
    calendars: normalizeCalendars(data.calendars),
    customColour: normalizeColour(data.customColour, defaults.customColour),
    customGradient: normalizeGradient(data.customGradient, defaults.customGradient),
    weatherPhoto: boolean(data.weatherPhoto, defaults.weatherPhoto),
    speed:
      typeof data.speed === "number" && Number.isFinite(data.speed)
        ? Math.max(speedRange.MIN, Math.min(speedRange.MAX, data.speed))
        : defaults.speed,
    showWeather: boolean(data.showWeather, defaults.showWeather),
    showTime: boolean(data.showTime, defaults.showTime),
    showDate: boolean(data.showDate, defaults.showDate),
    showNetwork: boolean(data.showNetwork, defaults.showNetwork),
    tempUnit: data.tempUnit === "C" || data.tempUnit === "F" ? data.tempUnit : defaults.tempUnit || locale.tempUnit(),
    timeZone: choice(data.timeZone, ["tv", "weather"] as const, defaults.timeZone),
    weatherLocation: location(data.weatherLocation),
    weatherShowLocation: boolean(data.weatherShowLocation, defaults.weatherShowLocation),
    dateFormat: choice(
      data.dateFormat,
      ["compact", "short", "long", "numeric-short", "numeric", "iso", "none"],
      defaults.dateFormat,
    ),
    language: text(data.language, defaults.language),
    numerals: choice(data.numerals, ["latn", "arab"], defaults.numerals),
    clockLayout: choice(data.clockLayout, ["classic", "custom"], defaults.clockLayout),
    aeroClockStyle: choice(data.aeroClockStyle, ["vertical", "horizontal", "minimal", "bold"], defaults.aeroClockStyle),
    timeFormat:
      data.timeFormat === "12" || data.timeFormat === "24"
        ? data.timeFormat
        : defaults.timeFormat || locale.timeFormat(),
    continueWatching: boolean(data.continueWatching, defaults.continueWatching),
    continueWatchingApps: ids(data.continueWatchingApps, 100),
    showContinueWatchingHeading: boolean(data.showContinueWatchingHeading, defaults.showContinueWatchingHeading),
    showInputsHeading: boolean(data.showInputsHeading, defaults.showInputsHeading),
    showLiveTv: boolean(data.showLiveTv, defaults.showLiveTv),
    hideDisconnectedHdmi: boolean(data.hideDisconnectedHdmi, defaults.hideDisconnectedHdmi),
    hdmiKeepVisible: dictionary<boolean>(data.hdmiKeepVisible, "boolean"),
    inputNames: dictionary<string>(data.inputNames, "string"),
  };
};
