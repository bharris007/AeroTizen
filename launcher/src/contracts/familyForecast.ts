import type { Store } from "../shared/state/createStore";

export interface FamilyHour {
  readonly code: number;
  readonly hour: number;
  // Chance of precipitation in percent, when the forecast has it.
  readonly precipitation?: number;
  readonly temperature: number;
}

export interface FamilyDay {
  readonly code: number;
  // Day of the month (1–31) from the forecast's own calendar date.
  // The full-screen view uses it when a weekday name would repeat past the first week.
  readonly dayOfMonth?: number;
  readonly high: number;
  readonly low: number;
  // Highest chance of precipitation in percent, when the forecast has it.
  readonly precipitation?: number;
  // 0 = Sunday ... 6 = Saturday, from the forecast's own calendar date.
  readonly weekday: number;
}

export type FamilyForecastStatus = "loading" | "ready" | "unavailable";

// Extra current conditions for the full-screen weather view; each is null when unknown.
// Wind speed is mph with Fahrenheit and km/h with Celsius.
export interface FamilyConditions {
  readonly feelsLike: number | null;
  readonly humidity: number | null;
  readonly windSpeed: number | null;
}

export interface FamilyForecastSnapshot {
  readonly code: number | null;
  readonly conditions: FamilyConditions;
  readonly days: readonly FamilyDay[];
  readonly high: number | null;
  readonly hours: readonly FamilyHour[];
  // Resolved place for this forecast. An empty or invalid saved place is Franklin, Tennessee.
  readonly latitude: number;
  readonly locationLabel: string;
  readonly longitude: number;
  readonly low: number | null;
  // True when the last successful update is more than about 3 hours old (both sources failing).
  // The days/hours are still today's forecast; "now" is this hour's forecast, and the card says "Updated …".
  readonly stale?: boolean;
  readonly status: FamilyForecastStatus;
  // Today's sunrise/sunset as local minutes after midnight, or null when unknown.
  readonly sunriseMinute: number | null;
  readonly sunsetMinute: number | null;
  readonly temperature: number | null;
  // IANA zone used for today's calendar. Franklin's default is America/Chicago.
  readonly timeZone: string;
  // When the shown forecast arrived (epoch ms), or null.
  readonly updatedAt?: number | null;
}

export interface FamilyForecastService extends Store<FamilyForecastSnapshot> {
  dispose(): void;
  start(): void;
}
