import type {
  FamilyConditions,
  FamilyDay,
  FamilyForecastService,
  FamilyForecastSnapshot,
  FamilyHour,
} from "../../contracts/familyForecast";
import type { SettingsStore, TemperatureUnit, WeatherLocation } from "../../contracts/preferences";
import type { WeatherPlatform } from "../../contracts/status";
import type { Store } from "../../shared/state/createStore";
import { zonedDate } from "../../shared/time/zonedDate";

import { familyForecastUrl, FRANKLIN_TIME_ZONE, resolveFamilyLocation } from "./familyLocation";
import { nwsCovers, nwsHourlyUrl, nwsPointsUrl, nwsToForecast } from "./nwsForecast";
import {
  CURRENT_MAX_AGE_MINUTES,
  type FamilyForecastReading,
  familyForecastSignature,
  parseFamilyForecast,
} from "./parseFamilyForecast";

const REFRESH_INTERVAL_MS = 20 * 60 * 1000;
// After a failed refresh, try again sooner (2, 4, 8, then every 15 minutes) instead of waiting 20.
const RETRY_BASE_MS = 2 * 60 * 1000;
const RETRY_MAX_MS = 15 * 60 * 1000;
// Older than this, the forecast is still drawn but marked "Updated …" and "now" comes from this hour's forecast.
const STALE_AFTER_MS = CURRENT_MAX_AGE_MINUTES * 60 * 1000;
const EMPTY_HOURS: readonly FamilyHour[] = Object.freeze([]);
const EMPTY_DAYS: readonly FamilyDay[] = Object.freeze([]);
const NO_CONDITIONS: FamilyConditions = Object.freeze({ feelsLike: null, humidity: null, windSpeed: null });

const sourceKey = (location: WeatherLocation, unit: TemperatureUnit) =>
  JSON.stringify([location.latitude, location.longitude, location.name, location.timezone || "", unit]);

const emptyReading = (): FamilyForecastReading => ({
  code: null,
  conditions: NO_CONDITIONS,
  days: EMPTY_DAYS,
  high: null,
  hours: EMPTY_HOURS,
  low: null,
  sunriseMinute: null,
  sunsetMinute: null,
  temperature: null,
  timeZone: "",
});

export const createFamilyForecast = ({
  clock,
  now,
  platform,
  settings,
  timers,
}: {
  clock: Store<number>;
  now: () => number;
  platform: WeatherPlatform;
  settings: Pick<SettingsStore, "getSnapshot" | "subscribe">;
  timers: Pick<Window, "clearInterval" | "setInterval">;
}): FamilyForecastService => {
  const listeners = new Set<() => void>();
  const requests = new Set<() => void>();
  const unsubscribers: (() => void)[] = [];
  let disposed = false;
  let started = false;
  let generation = 0;
  let interval: number | undefined;
  let payload: unknown = null;
  let payloadSource = "";
  let reading = emptyReading();
  // When the shown data last arrived (0 = never), and refresh bookkeeping. The clock tick (every 10 s) checks
  // these, so a stopped/suspended interval or a new day still triggers a fetch.
  let updatedAt = 0;
  let lastAttemptAt = 0;
  let failures = 0;
  let inFlight = false;
  const nwsHourly = new Map<string, string>();

  const place = () => resolveFamilyLocation(settings.getSnapshot().weatherLocation);
  const unit = (): TemperatureUnit => (settings.getSnapshot().tempUnit === "F" ? "F" : "C");
  const locationLabel = () => {
    const location = place();
    return location.label || location.name;
  };
  const build = (status: FamilyForecastSnapshot["status"]): FamilyForecastSnapshot => {
    const ready = status === "ready";
    const location = place();
    return Object.freeze({
      stale: ready && updatedAt > 0 && now() - updatedAt > STALE_AFTER_MS,
      updatedAt: ready && updatedAt > 0 ? updatedAt : null,
      code: ready ? reading.code : null,
      conditions: ready ? reading.conditions : NO_CONDITIONS,
      days: ready ? reading.days : EMPTY_DAYS,
      high: ready ? reading.high : null,
      hours: ready ? reading.hours : EMPTY_HOURS,
      latitude: location.latitude,
      locationLabel: location.label || location.name,
      longitude: location.longitude,
      low: ready ? reading.low : null,
      status,
      sunriseMinute: ready ? reading.sunriseMinute : null,
      sunsetMinute: ready ? reading.sunsetMinute : null,
      temperature: ready ? reading.temperature : null,
      timeZone: reading.timeZone || location.timezone || FRANKLIN_TIME_ZONE,
    });
  };
  let snapshot = build("loading");
  let publishedSignature = familyForecastSignature(
    "loading",
    locationLabel(),
    place().latitude,
    place().longitude,
    reading,
  );
  const publish = (status: FamilyForecastSnapshot["status"]) => {
    if (disposed) {
      return;
    }
    const location = place();
    const nextSignature =
      familyForecastSignature(status, location.label || location.name, location.latitude, location.longitude, reading) +
      (status === "ready" && now() - updatedAt > STALE_AFTER_MS ? "|stale@" + updatedAt : "");
    if (snapshot && nextSignature === publishedSignature) {
      return;
    }
    publishedSignature = nextSignature;
    snapshot = build(status);
    [...listeners].forEach((listener) => listener());
  };
  const cancelInFlight = () => {
    [...requests].forEach((cancel) => cancel());
    requests.clear();
  };
  const dayKey = (timestamp: number) => {
    const d = zonedDate(timestamp, place().timezone || FRANKLIN_TIME_ZONE);
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  };
  const isOld = () => updatedAt > 0 && now() - updatedAt > STALE_AFTER_MS;
  const due = () => {
    if (inFlight || !started || disposed) {
      return false;
    }
    const t = now();
    if (failures > 0) {
      return t - lastAttemptAt >= Math.min(RETRY_MAX_MS, RETRY_BASE_MS * Math.pow(2, failures - 1));
    }
    if (!updatedAt) {
      return t - lastAttemptAt >= RETRY_BASE_MS;
    }
    // A new day, or the 20-minute refresh is overdue (e.g. the TV slept and timers stopped).
    return dayKey(t) !== dayKey(updatedAt) || t - updatedAt >= REFRESH_INTERVAL_MS;
  };
  const project = () => {
    if (payload) {
      const parsed = parseFamilyForecast(payload, now(), place().timezone || FRANKLIN_TIME_ZONE, isOld());
      if (parsed) {
        reading = parsed;
        publish("ready");
      }
    }
    if (due()) {
      refresh();
    }
  };
  const refresh = () => {
    if (disposed || !started) {
      return;
    }
    cancelInFlight();
    generation += 1;
    const version = generation;
    const location = place();
    const currentUnit = unit();
    const source = sourceKey(location, currentUnit);
    if (source !== payloadSource) {
      payload = null;
      payloadSource = "";
      reading = emptyReading();
      updatedAt = 0;
      failures = 0;
      publish("loading");
    }
    const requestedZone = location.timezone || FRANKLIN_TIME_ZONE;
    lastAttemptAt = now();
    inFlight = true;
    // One cancellable request; `next` runs with the parsed JSON (or null) unless this refresh was superseded.
    const request = (url: string, next: (data: unknown) => void) => {
      let finished = false;
      let abort = () => {};
      const cancel = () => {
        if (!finished) {
          finished = true;
          requests.delete(cancel);
          abort();
          if (version === generation) {
            inFlight = false;
          }
        }
      };
      requests.add(cancel);
      abort = platform.requestJSON(url, (data) => {
        if (finished || disposed) {
          return;
        }
        finished = true;
        requests.delete(cancel);
        if (version !== generation) {
          return;
        }
        next(data);
      });
      if (finished) {
        abort();
      }
    };
    const accept = (data: unknown) => {
      const parsed = parseFamilyForecast(data, now(), requestedZone);
      if (!parsed) {
        return false;
      }
      inFlight = false;
      failures = 0;
      updatedAt = now();
      payload = data;
      payloadSource = source;
      reading = parsed;
      publish("ready");
      return true;
    };
    const fail = () => {
      inFlight = false;
      failures += 1;
      if (!payload) {
        publish("unavailable");
        return;
      }
      project(); // keep showing the last forecast, re-dated for today (marked "Updated …" once it is old)
    };
    const fromNws = (hourlyUrl: string) =>
      request(hourlyUrl, (data) => {
        if (!accept(nwsToForecast(data, currentUnit, requestedZone))) {
          nwsHourly.delete(source);
          fail();
        }
      });
    request(familyForecastUrl(location, currentUnit), (data) => {
      if (accept(data)) {
        return;
      }
      if (!nwsCovers(location)) {
        fail();
        return;
      }
      const known = nwsHourly.get(source);
      if (known) {
        fromNws(known);
        return;
      }
      request(nwsPointsUrl(location), (points) => {
        const hourlyUrl = nwsHourlyUrl(points);
        if (!hourlyUrl) {
          fail();
          return;
        }
        nwsHourly.set(source, hourlyUrl);
        fromNws(hourlyUrl);
      });
    });
  };
  const reconcile = () => {
    if (disposed || !started) {
      return;
    }
    if (sourceKey(place(), unit()) !== payloadSource) {
      refresh();
      return;
    }
    publish(payload ? "ready" : "loading");
  };
  const getSnapshot = () => snapshot;
  return {
    getSnapshot,
    subscribe(listener) {
      if (disposed) {
        return () => undefined;
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start() {
      if (disposed || started) {
        return;
      }
      started = true;
      unsubscribers.push(settings.subscribe(reconcile), clock.subscribe(project));
      interval = timers.setInterval(refresh, REFRESH_INTERVAL_MS);
      reconcile();
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      generation += 1;
      if (interval !== undefined) {
        timers.clearInterval(interval);
        interval = undefined;
      }
      cancelInFlight();
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      listeners.clear();
    },
  };
};
