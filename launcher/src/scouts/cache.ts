import { BUILD_SCOUTS_PINS_TOKEN } from "./buildToken";
import type { ScoutsPins, ScoutsProgress } from "./model";
import { cleanApiBaseUrl, normalizePins, normalizeProgress } from "./normalize";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

export const DEFAULT_SCOUTS_API_BASE_URL = "https://aerotizen-cal.vercel.app";
export const PINS_TOKEN_LIMIT = 200;
export const SCOUTS_CACHE_KEY = "aerotizen.scouts.v1";

export interface ScoutsCacheRecord {
  readonly apiBaseUrl: string;
  readonly pins: ScoutsPins;
  readonly pinsToken: string;
  readonly progress: ScoutsProgress;
}

export interface ScoutsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

// A saved token replaces the one baked into the widget. A blank value keeps the build token.
export const effectivePinsToken = (saved: string, built: string) => {
  const trimmed = saved.trim().slice(0, PINS_TOKEN_LIMIT);
  return trimmed || built.trim().slice(0, PINS_TOKEN_LIMIT);
};

export const fallbackCache = (): ScoutsCacheRecord => ({
  apiBaseUrl: DEFAULT_SCOUTS_API_BASE_URL,
  pins: SCOUTS_SEED_PINS,
  pinsToken: BUILD_SCOUTS_PINS_TOKEN,
  progress: SCOUTS_SEED_PROGRESS,
});

export const parseCache = (raw: string | null): ScoutsCacheRecord => {
  const fallback = fallbackCache();
  if (!raw) {
    return fallback;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return fallback;
  }
  const item = record(parsed);
  if (!item) {
    return fallback;
  }
  const apiBaseUrl =
    typeof item.apiBaseUrl === "string" ? cleanApiBaseUrl(item.apiBaseUrl, fallback.apiBaseUrl) : fallback.apiBaseUrl;
  const pinsToken = effectivePinsToken(
    typeof item.pinsToken === "string" ? item.pinsToken : "",
    BUILD_SCOUTS_PINS_TOKEN,
  );
  return {
    apiBaseUrl,
    pins: normalizePins(item.pins) ?? fallback.pins,
    pinsToken,
    progress: normalizeProgress(item.progress) ?? fallback.progress,
  };
};

export const serializeCache = (cached: ScoutsCacheRecord) => JSON.stringify(cached);
