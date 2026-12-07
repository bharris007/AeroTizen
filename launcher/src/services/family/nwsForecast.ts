import type { TemperatureUnit, WeatherLocation } from "../../contracts/preferences";
import { finiteNumber, record, text } from "../weather/readings";

// Fallback for US places when Open-Meteo fails: the National Weather Service (api.weather.gov, no key,
// CORS open). Two requests: /points (cached per place) -> forecastHourly. The hourly periods are turned
// into the same shape Open-Meteo returns, so parseFamilyForecast handles both sources alike.
const NWS_POINTS_URL = "https://api.weather.gov/points/";
const STAMP = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/;

export const nwsPointsUrl = (location: WeatherLocation) =>
  NWS_POINTS_URL + location.latitude.toFixed(4) + "," + location.longitude.toFixed(4);

// NWS only covers the United States and its territories.
export const nwsCovers = (location: WeatherLocation) =>
  location.country_code
    ? location.country_code.toUpperCase() === "US"
    : location.latitude > 15 && location.longitude < -60;

export const nwsHourlyUrl = (points: unknown): string | null => {
  const url = text(record(record(points)?.properties)?.forecastHourly);
  return url && /^https:\/\/api\.weather\.gov\//.test(url) ? url : null;
};

// WMO weather codes (what the rest of the launcher draws) from the NWS short forecast text.
export const nwsCode = (forecast: string): number => {
  const f = forecast.toLowerCase();
  if (/thunder|t-storm/.test(f)) {
    return 95;
  }
  if (/freezing|sleet|ice/.test(f)) {
    return 66;
  }
  const light = /light|chance|slight/.test(f);
  const heavy = /heavy/.test(f);
  if (/snow|flurr|blizzard/.test(f)) {
    if (heavy) {
      return 75;
    }
    return light ? 71 : 73;
  }
  if (/drizzle/.test(f)) {
    return 51;
  }
  if (/shower/.test(f)) {
    return 80;
  }
  if (/rain/.test(f)) {
    if (heavy) {
      return 65;
    }
    return light ? 61 : 63;
  }
  if (/fog|haze|smoke/.test(f)) {
    return 45;
  }
  if (/mostly cloudy|overcast|^cloudy|\scloudy/.test(f)) {
    return 3;
  }
  if (/partly/.test(f)) {
    return 2;
  }
  if (/mostly (sunny|clear)/.test(f)) {
    return 1;
  }
  if (/sunny|clear|fair/.test(f)) {
    return 0;
  }
  return 3;
};

const toUnit = (fahrenheit: number, unit: TemperatureUnit) =>
  unit === "F" ? fahrenheit : Math.round((((fahrenheit - 32) * 5) / 9) * 10) / 10;
const windNumber = (value: unknown, unit: TemperatureUnit) => {
  const match = typeof value === "string" ? /(\d+)(?:\s*to\s*(\d+))?\s*mph/.exec(value) : null;
  if (!match) {
    return null;
  }
  const mph = Number(match[2] || match[1]);
  return unit === "F" ? mph : Math.round(mph * 1.609);
};
const percentValue = (value: unknown) => {
  const v = record(value)?.value;
  return finiteNumber(v) ? v : null;
};

// Builds an Open-Meteo-shaped payload (current / hourly / daily) from NWS forecastHourly.
export const nwsToForecast = (hourly: unknown, unit: TemperatureUnit, timeZone: string): unknown => {
  const periods = record(record(hourly)?.properties)?.periods;
  if (!Array.isArray(periods) || !periods.length) {
    return null;
  }
  const time: string[] = [];
  const temperature: number[] = [];
  const code: number[] = [];
  const chance: (number | null)[] = [];
  const byDay = new Map<string, { codes: number[]; high: number; low: number; rain: number }>();
  let first: Record<string, unknown> | null = null;
  for (const item of periods as unknown[]) {
    const p = record(item);
    const stamp = p && typeof p.startTime === "string" ? STAMP.exec(p.startTime) : null;
    if (!p || !stamp || !finiteNumber(p.temperature)) {
      continue;
    }
    const fahrenheit = text(p.temperatureUnit) === "C" ? (p.temperature * 9) / 5 + 32 : p.temperature;
    const value = toUnit(fahrenheit, unit);
    const wmo = nwsCode(text(p.shortForecast) || "");
    const pop = percentValue(p.probabilityOfPrecipitation);
    if (!first) {
      first = p;
    }
    time.push(stamp[1] + "T" + stamp[2]);
    temperature.push(value);
    code.push(wmo);
    chance.push(pop);
    const day = byDay.get(stamp[1]) || { codes: [], high: -Infinity, low: Infinity, rain: 0 };
    day.high = Math.max(day.high, value);
    day.low = Math.min(day.low, value);
    day.rain = Math.max(day.rain, pop || 0);
    const hour = Number(stamp[2].slice(0, 2));
    if (hour >= 8 && hour <= 20) {
      day.codes.push(wmo);
    }
    byDay.set(stamp[1], day);
  }
  if (!first || !time.length) {
    return null;
  }
  const dates = [...byDay.keys()];
  // The day's picture is its most significant daytime weather (WMO codes rise with severity).
  const dayCode = (d: { codes: number[] }) => (d.codes.length ? Math.max(...d.codes) : 3);
  return {
    current: {
      apparent_temperature: null,
      relative_humidity_2m: percentValue(first.relativeHumidity),
      temperature_2m: temperature[0],
      time: time[0],
      weather_code: code[0],
      wind_speed_10m: windNumber(first.windSpeed, unit),
    },
    daily: {
      precipitation_probability_max: dates.map((d) => byDay.get(d)!.rain),
      temperature_2m_max: dates.map((d) => byDay.get(d)!.high),
      temperature_2m_min: dates.map((d) => byDay.get(d)!.low),
      time: dates,
      weather_code: dates.map((d) => dayCode(byDay.get(d)!)),
    },
    hourly: { precipitation_probability: chance, temperature_2m: temperature, time, weather_code: code },
    source: "nws",
    timezone: text(record(record(hourly)?.properties)?.timeZone) || timeZone,
  };
};
