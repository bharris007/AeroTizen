import { normalizeBingoChecks } from "./bingoCard";

export const BINGO_STORAGE_PREFIX = "aerotizen.christmas.bingo-";

export interface BingoStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// A season is a calendar year: the card fills through December and the new year's
// key starts a fresh card from January 1.
export const bingoStorageKey = (now: Date) => BINGO_STORAGE_PREFIX + now.getFullYear();

export const parseBingoChecks = (raw: string | null): readonly number[] => {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? normalizeBingoChecks(parsed) : [];
  } catch {
    return [];
  }
};

export const serializeBingoChecks = (checked: readonly number[]) => JSON.stringify(checked);
