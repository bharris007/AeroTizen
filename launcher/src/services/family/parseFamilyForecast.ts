import type { FamilyConditions, FamilyDay, FamilyForecastSnapshot, FamilyHour } from "../../contracts/familyForecast";
import { zonedDate } from "../../shared/time/zonedDate";
import { finiteNumber, record, text } from "../weather/readings";

// The Home pane shows the first eight hours; the full-screen view shows all of them.
const HOURLY_STRIP_LENGTH = 12;
const DAILY_DATE = /^(\d{4})-(\d{2})-(\d{2})/;
const DAILY_TIME = /T(\d{2}):(\d{2})/;
const HOURLY_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;
// A "current" reading older than this is never shown as now; the forecast for this hour is used instead.
export const CURRENT_MAX_AGE_MINUTES = 3 * 60;

interface WallClock {
  readonly day: number;
  readonly hour: number;
  readonly month: number;
  readonly year: number;
}

export interface FamilyForecastReading {
  readonly code: number | null;
  readonly conditions: FamilyConditions;
  // True when temperature/code come from this hour's forecast because the reported current reading was too old.
  readonly currentFromForecast?: boolean;
  readonly days: readonly FamilyDay[];
  readonly high: number | null;
  readonly hours: readonly FamilyHour[];
  readonly low: number | null;
  readonly sunriseMinute: number | null;
  readonly sunsetMinute: number | null;
  readonly temperature: number | null;
  readonly timeZone: string;
}

const wallFromTimestamp = (timestamp: number, timeZone: string): WallClock => {
  const zoned = zonedDate(timestamp, timeZone);
  return {
    day: zoned.getDate(),
    hour: zoned.getHours(),
    month: zoned.getMonth() + 1,
    year: zoned.getFullYear(),
  };
};

const wallFromStamp = (value: string): WallClock | null => {
  const match = HOURLY_TIME.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23) {
    return null;
  }
  return { day, hour, month, year };
};

const dayNumber = (year: number, month: number, day: number) => Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
const wallMinutes = (clock: WallClock, minute = 0) =>
  dayNumber(clock.year, clock.month, clock.day) * 1440 + clock.hour * 60 + minute;

const isAtOrAfterHour = (sample: WallClock, now: WallClock) => {
  if (sample.year !== now.year) {
    return sample.year > now.year;
  }
  if (sample.month !== now.month) {
    return sample.month > now.month;
  }
  if (sample.day !== now.day) {
    return sample.day > now.day;
  }
  return sample.hour >= now.hour;
};

const list = (value: unknown): readonly unknown[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  const items: unknown[] = [];
  for (let index = 0; index < value.length; index++) {
    const item: unknown = value[index];
    items.push(item);
  }
  return items;
};

const firstNumber = (value: unknown) => {
  const items = list(value);
  return finiteNumber(items[0]) ? items[0] : null;
};

const minuteOfDay = (value: unknown) => {
  const match = typeof value === "string" ? DAILY_TIME.exec(value) : null;
  if (!match) {
    return null;
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour > 23 || minute > 59 ? null : hour * 60 + minute;
};

const percent = (value: unknown) => (finiteNumber(value) && value >= 0 && value <= 100 ? Math.round(value) : null);
const withPrecipitation = <T extends object>(item: T, value: unknown): T => {
  const chance = percent(value);
  return chance === null ? item : { ...item, precipitation: chance };
};
const NO_CONDITIONS: FamilyConditions = Object.freeze({ feelsLike: null, humidity: null, windSpeed: null });
const optionalNumber = (value: unknown) => (finiteNumber(value) ? value : null);

interface ParsedDays {
  readonly days: readonly FamilyDay[];
  // Index into the daily arrays for today's date, or -1 when the block has no usable dates.
  readonly todayIndex: number;
}

// Days before today's date (in the forecast's zone) are dropped, so "Today" is always the real today
// even when the payload was fetched yesterday.
const parseDays = (daily: Record<string, unknown> | null, today: number): ParsedDays => {
  const dates = list(daily?.time);
  const codes = list(daily?.weather_code);
  const highs = list(daily?.temperature_2m_max);
  const lows = list(daily?.temperature_2m_min);
  const chances = list(daily?.precipitation_probability_max);
  const count = Math.min(dates.length, codes.length, highs.length, lows.length);
  const days: FamilyDay[] = [];
  let todayIndex = -1;
  for (let index = 0; index < dates.length; index++) {
    const stamp = dates[index];
    const match = typeof stamp === "string" ? DAILY_DATE.exec(stamp) : null;
    if (match && dayNumber(Number(match[1]), Number(match[2]), Number(match[3])) === today) {
      todayIndex = index;
    }
  }
  for (let index = 0; index < count; index++) {
    const stamp = dates[index];
    const match = typeof stamp === "string" ? DAILY_DATE.exec(stamp) : null;
    const code = codes[index];
    const high = highs[index];
    const low = lows[index];
    if (!match || !finiteNumber(code) || !finiteNumber(high) || !finiteNumber(low)) {
      continue;
    }
    if (dayNumber(Number(match[1]), Number(match[2]), Number(match[3])) < today) {
      continue;
    }
    const monthDay = Number(match[3]);
    const weekday = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, monthDay)).getUTCDay();
    const dated = monthDay >= 1 && monthDay <= 31 ? { dayOfMonth: monthDay } : {};
    days.push(Object.freeze(withPrecipitation({ code, ...dated, high, low, weekday }, chances[index])));
  }
  return { days: Object.freeze(days), todayIndex };
};
const at = (value: unknown, index: number) => {
  const item = list(value)[index];
  return finiteNumber(item) ? item : null;
};

// Open-Meteo hourly stamps are local wall times in the requested zone, not UTC.
export const parseFamilyForecast = (
  data: unknown,
  timestamp: number,
  requestedZone: string,
  // Set when the whole payload is older than CURRENT_MAX_AGE_MINUTES (the service knows when it arrived).
  payloadIsOld = false,
): FamilyForecastReading | null => {
  const body = record(data);
  if (!body || body.error) {
    return null;
  }
  const current = record(body.current);
  const temperature = current && finiteNumber(current.temperature_2m) ? current.temperature_2m : null;
  const code = current && finiteNumber(current.weather_code) ? current.weather_code : null;
  const daily = record(body.daily);
  const reported = text(body.timezone);
  const timeZone = reported && !/\s/.test(reported) ? reported : requestedZone;
  const now = wallFromTimestamp(timestamp, timeZone);
  const { days, todayIndex } = parseDays(daily, dayNumber(now.year, now.month, now.day));
  const hasDates = list(daily?.time).length > 0;
  // Today's high/low/sun times come from today's row, not simply the first row (which may be yesterday).
  const todayValue = (value: unknown) => {
    if (!hasDates) {
      return firstNumber(value);
    }
    return todayIndex < 0 ? null : at(value, todayIndex);
  };
  const high = todayValue(daily?.temperature_2m_max);
  const low = todayValue(daily?.temperature_2m_min);
  if (temperature === null && high === null && low === null) {
    return null;
  }
  const hourly = record(body.hourly);
  const times = list(hourly?.time);
  const temperatures = list(hourly?.temperature_2m);
  const codes = list(hourly?.weather_code);
  const hourlyChances = list(hourly?.precipitation_probability);
  const count = Math.min(times.length, temperatures.length, codes.length);
  const samples: { chance: unknown; clock: WallClock; code: number; temperature: number }[] = [];
  for (let index = 0; index < count; index++) {
    const stamp = times[index];
    const sampleTemperature = temperatures[index];
    const sampleCode = codes[index];
    const clock = typeof stamp === "string" ? wallFromStamp(stamp) : null;
    if (!clock || !finiteNumber(sampleTemperature) || !finiteNumber(sampleCode)) {
      continue;
    }
    samples.push({ chance: hourlyChances[index], clock, code: sampleCode, temperature: sampleTemperature });
  }
  const start = samples.findIndex((sample) => isAtOrAfterHour(sample.clock, now));
  const selected = start < 0 ? [] : samples.slice(start, start + HOURLY_STRIP_LENGTH);
  const hours = Object.freeze(
    selected.map((sample) =>
      Object.freeze(
        withPrecipitation(
          {
            code: sample.code,
            hour: sample.clock.hour,
            temperature: sample.temperature,
          },
          sample.chance,
        ),
      ),
    ),
  );
  // Never show an old "current" reading as now: use this hour's forecast (or nothing) instead.
  const reportedAt = current && typeof current.time === "string" ? wallFromStamp(current.time) : null;
  const reportedMinute = reportedAt && current ? Number(HOURLY_TIME.exec(String(current.time))?.[5] || 0) : 0;
  const currentAge = reportedAt
    ? wallMinutes(now, zonedDate(timestamp, timeZone).getMinutes()) - wallMinutes(reportedAt, reportedMinute)
    : 0;
  const currentTooOld = payloadIsOld || currentAge > CURRENT_MAX_AGE_MINUTES;
  if (currentTooOld) {
    const thisHour = selected[0] && wallMinutes(selected[0].clock) === wallMinutes(now) ? selected[0] : null;
    return Object.freeze({
      code: thisHour ? thisHour.code : null,
      conditions: NO_CONDITIONS,
      currentFromForecast: true,
      days,
      high,
      hours,
      low,
      sunriseMinute: todayIndex < 0 ? null : minuteOfDay(list(daily?.sunrise)[todayIndex]),
      sunsetMinute: todayIndex < 0 ? null : minuteOfDay(list(daily?.sunset)[todayIndex]),
      temperature: thisHour ? thisHour.temperature : null,
      timeZone,
    });
  }
  return Object.freeze({
    code,
    conditions: Object.freeze({
      feelsLike: optionalNumber(current?.apparent_temperature),
      humidity: percent(current?.relative_humidity_2m),
      windSpeed:
        current && finiteNumber(current.wind_speed_10m) && current.wind_speed_10m >= 0 ? current.wind_speed_10m : null,
    }),
    days,
    high,
    hours,
    low,
    sunriseMinute: minuteOfDay(list(daily?.sunrise)[hasDates ? todayIndex : 0]),
    sunsetMinute: minuteOfDay(list(daily?.sunset)[hasDates ? todayIndex : 0]),
    temperature,
    timeZone,
  });
};

export const familyForecastSignature = (
  status: FamilyForecastSnapshot["status"],
  locationLabel: string,
  latitude: number,
  longitude: number,
  reading: FamilyForecastReading,
) =>
  JSON.stringify([
    status,
    locationLabel,
    latitude,
    longitude,
    reading.timeZone,
    status === "ready" ? reading.temperature : null,
    status === "ready" ? reading.code : null,
    status === "ready" ? reading.high : null,
    status === "ready" ? reading.low : null,
    status === "ready" ? reading.hours.map((hour) => [hour.hour, hour.temperature, hour.code, hour.precipitation]) : [],
    status === "ready"
      ? reading.days.map((day) => [day.weekday, day.dayOfMonth, day.high, day.low, day.code, day.precipitation])
      : [],
    status === "ready" ? reading.conditions : null,
    status === "ready" ? [reading.sunriseMinute, reading.sunsetMinute] : [],
  ]);
