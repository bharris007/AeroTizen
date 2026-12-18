import { expect, test } from "vitest";

import { nwsCode, nwsCovers, nwsHourlyUrl, nwsToForecast } from "./nwsForecast";
import { parseFamilyForecast } from "./parseFamilyForecast";

const period = (start: string, temperature: number, shortForecast: string, pop = 0) => ({
  probabilityOfPrecipitation: { value: pop },
  relativeHumidity: { value: 80 },
  shortForecast,
  startTime: start + ":00-06:00",
  temperature,
  temperatureUnit: "F",
  windSpeed: "15 mph",
});

test("maps NWS hourly into a forecast the launcher can show", () => {
  const periods = [
    period("2026-12-07T07:00", 42, "Cloudy"),
    period("2026-12-07T12:00", 55, "Mostly Cloudy"),
    period("2026-12-07T15:00", 58, "Partly Sunny", 20),
    period("2026-12-08T03:00", 36, "Mostly Clear"),
    period("2026-12-08T13:00", 48, "Chance Light Rain", 40),
  ];
  const payload = nwsToForecast({ properties: { periods } }, "F", "America/Chicago");
  const reading = parseFamilyForecast(payload, Date.UTC(2026, 11, 7, 13, 16), "America/Chicago");
  expect(reading).toMatchObject({ code: 3, high: 58, low: 42, temperature: 42 });
  expect(reading?.days).toEqual([
    { code: 3, dayOfMonth: 7, high: 58, low: 42, precipitation: 20, weekday: 1 },
    { code: 61, dayOfMonth: 8, high: 48, low: 36, precipitation: 40, weekday: 2 },
  ]);
  expect(reading?.conditions).toMatchObject({ humidity: 80, windSpeed: 15 });
});

test("NWS helpers", () => {
  expect(nwsToForecast({ properties: { periods: [] } }, "F", "America/Chicago")).toBeNull();
  expect(
    nwsHourlyUrl({ properties: { forecastHourly: "https://api.weather.gov/gridpoints/OHX/48,46/forecast/hourly" } }),
  ).toBe("https://api.weather.gov/gridpoints/OHX/48,46/forecast/hourly");
  expect(nwsHourlyUrl({ properties: { forecastHourly: "https://evil.example/x" } })).toBeNull();
  expect(nwsCode("Slight Chance Rain Showers")).toBe(80);
  expect(nwsCode("Sunny")).toBe(0);
  expect(nwsCode("Chance Showers And Thunderstorms")).toBe(95);
  expect(nwsCovers({ country_code: "GB", latitude: 51, longitude: 0, name: "London" })).toBe(false);
  expect(nwsCovers({ country_code: "US", latitude: 35.9, longitude: -86.9, name: "Franklin" })).toBe(true);
});
