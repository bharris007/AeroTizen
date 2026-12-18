import { expect, test } from "vitest";

import { parseFamilyForecast } from "./parseFamilyForecast";

// 2026-01-16T05:10:00Z is 23:10 in America/Chicago on 15 January.
const LATE_EVENING = Date.UTC(2026, 0, 16, 5, 10);

const hours = (start: number, count: number, day = "2026-01-15") =>
  Array.from({ length: count }, (_, index) => {
    const hour = start + index;
    const stampDay = hour > 23 ? "2026-01-16" : day;
    const clock = hour % 24;
    return stampDay + "T" + String(clock).padStart(2, "0") + ":00";
  });

test("keeps today's high and low and the next eight hours across midnight", () => {
  const reading = parseFamilyForecast(
    {
      current: { temperature_2m: 31.2, weather_code: 1 },
      daily: { temperature_2m_max: [40.4], temperature_2m_min: [20.2] },
      hourly: {
        temperature_2m: [30, 29, 28, 27, 26, 25, 24, 23, 22],
        time: [...hours(22, 2), ...hours(0, 7, "2026-01-16")],
        weather_code: [0, 1, 2, 3, 3, 3, 3, 3, 1],
      },
      timezone: "America/Chicago",
    },
    LATE_EVENING,
    "America/Chicago",
  );

  expect(reading).toMatchObject({
    code: 1,
    high: 40.4,
    low: 20.2,
    temperature: 31.2,
    timeZone: "America/Chicago",
  });
  expect(reading?.hours.map((hour) => hour.hour)).toEqual([23, 0, 1, 2, 3, 4, 5, 6]);
  expect(reading?.hours[0]).toMatchObject({ code: 1, temperature: 29 });
});

test("returns null when the forecast has no temperatures", () => {
  expect(parseFamilyForecast({ error: true }, LATE_EVENING, "America/Chicago")).toBeNull();
  expect(parseFamilyForecast({ current: {} }, LATE_EVENING, "America/Chicago")).toBeNull();
});

test("parses the five-day strip and today's sunrise and sunset", () => {
  const reading = parseFamilyForecast(
    {
      current: { temperature_2m: 60, weather_code: 3 },
      daily: {
        sunrise: ["2026-01-15T07:05", "2026-01-16T07:05"],
        sunset: ["2026-01-15T16:55", "2026-01-16T16:56"],
        temperature_2m_max: [61, 55, "bad"],
        temperature_2m_min: [40, 38, 30],
        time: ["2026-01-15", "2026-01-16", "2026-01-17"],
        weather_code: [3, 61, 0],
      },
    },
    LATE_EVENING,
    "America/Chicago",
  );

  expect(reading?.sunriseMinute).toBe(7 * 60 + 5);
  expect(reading?.sunsetMinute).toBe(16 * 60 + 55);
  expect(reading?.days).toEqual([
    { code: 3, dayOfMonth: 15, high: 61, low: 40, weekday: 4 },
    { code: 61, dayOfMonth: 16, high: 55, low: 38, weekday: 5 },
  ]);
});

test("keeps ten days from today and drops a row from yesterday", () => {
  const dates = Array.from({ length: 11 }, (_, index) => "2026-01-" + String(14 + index).padStart(2, "0"));
  const reading = parseFamilyForecast(
    {
      current: { temperature_2m: 60, weather_code: 3 },
      daily: {
        temperature_2m_max: dates.map((_, index) => 50 + index),
        temperature_2m_min: dates.map((_, index) => 30 + index),
        time: dates,
        weather_code: dates.map(() => 1),
      },
    },
    LATE_EVENING,
    "America/Chicago",
  );

  expect(reading?.days).toHaveLength(10);
  expect(reading?.days[0]).toMatchObject({ dayOfMonth: 15, weekday: 4 });
  expect(reading?.days[9]).toMatchObject({ dayOfMonth: 24, weekday: 6 });
  expect(reading?.days.map((day) => day.dayOfMonth)).toEqual([15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
});

test("leaves days and sun times empty when the daily block lacks them", () => {
  const reading = parseFamilyForecast(
    { current: { temperature_2m: 60, weather_code: 3 }, daily: { temperature_2m_max: [61], temperature_2m_min: [40] } },
    LATE_EVENING,
    "America/Chicago",
  );

  expect(reading?.days).toEqual([]);
  expect(reading?.sunriseMinute).toBeNull();
  expect(reading?.sunsetMinute).toBeNull();
});

// Bryan's TV, Mon 7 Dec 2026 07:16 CT, still holding Sunday afternoon's payload.
const MONDAY_MORNING = Date.UTC(2026, 11, 7, 13, 16);
const sundayPayload = () => ({
  current: { temperature_2m: 64, time: "2026-12-06T15:00", weather_code: 2 },
  daily: {
    temperature_2m_max: [70, 56, 54, 52, 53, 50, 49],
    temperature_2m_min: [56, 36, 34, 42, 37, 33, 30],
    time: ["2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"],
    weather_code: [61, 3, 1, 2, 3, 0, 0],
  },
  hourly: {
    temperature_2m: Array.from({ length: 48 }, (_, i) => 60 - i / 2),
    time: Array.from({ length: 48 }, (_, i) => {
      const h = 12 + i;
      const day = ["2026-12-06", "2026-12-07", "2026-12-08"][Math.floor(h / 24)];
      return day + "T" + String(h % 24).padStart(2, "0") + ":00";
    }),
    weather_code: Array.from({ length: 48 }, () => 3),
  },
  timezone: "America/Chicago",
});

test("a payload from yesterday starts at today, with today's high/low and no old 'current'", () => {
  const reading = parseFamilyForecast(sundayPayload(), MONDAY_MORNING, "America/Chicago");
  expect(reading?.days[0]).toMatchObject({ high: 56, low: 36, weekday: 1 });
  expect(reading?.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6]);
  expect(reading?.high).toBe(56);
  expect(reading?.low).toBe(36);
  // 64° from Sunday 3 PM is never shown as now; this hour's forecast (07:00 Monday, index 19) is.
  expect(reading?.temperature).toBe(60 - 19 / 2);
  expect(reading?.currentFromForecast).toBe(true);
  expect(reading?.hours[0]?.hour).toBe(7);
});

test("a fresh current reading is kept", () => {
  const data = sundayPayload();
  data.current = { temperature_2m: 45.7, time: "2026-12-07T07:15", weather_code: 3 };
  const reading = parseFamilyForecast(data, MONDAY_MORNING, "America/Chicago");
  expect(reading?.temperature).toBe(45.7);
  expect(reading?.currentFromForecast).toBeUndefined();
});
