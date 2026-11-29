import { expect, test } from "vitest";

import { bingoStorageKey, parseBingoChecks, serializeBingoChecks } from "./bingoStorage";

test("the card is saved per season and January starts the next season", () => {
  expect(bingoStorageKey(new Date(2026, 10, 1))).toBe("aerotizen.christmas.bingo-2026");
  expect(bingoStorageKey(new Date(2026, 11, 31, 23, 59))).toBe("aerotizen.christmas.bingo-2026");
  expect(bingoStorageKey(new Date(2027, 0, 1, 0, 0))).toBe("aerotizen.christmas.bingo-2027");
});

test("saved checks round-trip, and invalid or stray values fall back to a clean card", () => {
  expect(parseBingoChecks(serializeBingoChecks([2, 9, 24]))).toEqual([2, 9, 24]);
  expect(parseBingoChecks(null)).toEqual([]);
  expect(parseBingoChecks("{oops")).toEqual([]);
  expect(parseBingoChecks('{"checked":[1]}')).toEqual([]);
  expect(parseBingoChecks('[24, 12, 3, 3, -1, 25, 1.5, "4"]')).toEqual([3, 24]);
});
