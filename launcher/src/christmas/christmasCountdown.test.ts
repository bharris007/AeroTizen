import { expect, test } from "vitest";

import { getCountdown, memorialDay, msUntilNextMinute, padCountdownUnit, shownCountdown } from "./christmasCountdown";

test("counts whole days, hours and minutes to the next local midnight target", () => {
  expect(getCountdown(new Date(2026, 11, 27, 14, 7))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 4,
    hours: 9,
    minutes: 53,
  });
});

test("the countdown agrees with the wall clock and turns over exactly on the minute", () => {
  expect(getCountdown(new Date(2026, 11, 31, 18, 30, 0))).toMatchObject({ hours: 5, minutes: 30 });
  expect(getCountdown(new Date(2026, 11, 31, 18, 30, 59, 999))).toMatchObject({ hours: 5, minutes: 30 });
  expect(getCountdown(new Date(2026, 11, 31, 18, 31, 0))).toMatchObject({ hours: 5, minutes: 29 });
});

test("a whole day left reads as one day rather than 23 h 60 min", () => {
  expect(getCountdown(new Date(2026, 11, 31, 0, 0, 0))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 1,
    hours: 0,
    minutes: 0,
  });
  expect(getCountdown(new Date(2026, 11, 31, 0, 0, 59))).toMatchObject({ days: 1, hours: 0, minutes: 0 });
  expect(getCountdown(new Date(2026, 11, 31, 0, 1, 0))).toMatchObject({ days: 0, hours: 23, minutes: 59 });
});

test("the last minute of New Year's Eve still shows one minute instead of zero", () => {
  expect(getCountdown(new Date(2026, 11, 31, 23, 59, 59, 500))).toEqual({
    kind: "countdown",
    eventId: "newYearsEve",
    days: 0,
    hours: 0,
    minutes: 1,
  });
});

test.each([
  [new Date(2026, 11, 27, 12, 0), { kind: "countdown", eventId: "newYearsEve" }],
  [new Date(2026, 11, 31, 23, 0), { kind: "countdown", eventId: "newYearsEve" }],
  [new Date(2027, 0, 1, 0, 0), { kind: "celebration", eventId: "newYearsEve" }],
  [new Date(2027, 0, 1, 23, 59), { kind: "celebration", eventId: "newYearsEve" }],
  [new Date(2027, 0, 2, 0, 0), { kind: "countdown", eventId: "springBreak" }],
  [new Date(2027, 2, 15, 8, 0), { kind: "celebration", eventId: "springBreak" }],
  [new Date(2027, 2, 16, 0, 0), { kind: "countdown", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 27, 12, 0), { kind: "celebration", eventId: "endOfSchoolYear" }],
  [new Date(2027, 4, 28, 0, 0), { kind: "countdown", eventId: "cabinInTheWoods" }],
  [new Date(2027, 4, 31, 18, 0), { kind: "celebration", eventId: "cabinInTheWoods" }],
  [new Date(2027, 5, 1, 0, 0), { kind: "countdown", eventId: "fourthOfJuly" }],
  [new Date(2027, 6, 5, 0, 0), { kind: "countdown", eventId: "christmas" }],
  [new Date(2027, 11, 25, 9, 0), { kind: "celebration", eventId: "christmas" }],
  [new Date(2027, 11, 26, 0, 0), { kind: "countdown", eventId: "newYearsEve" }],
] as const)("the family schedule selects the active event at %s", (now, expected) => {
  expect(getCountdown(now)).toMatchObject(expected);
});

test("Memorial Day is the last Monday in May", () => {
  expect(memorialDay(2027)).toEqual(new Date(2027, 4, 31));
  expect(memorialDay(2028)).toEqual(new Date(2028, 4, 29));
});

test("later school years keep the published Williamson County dates", () => {
  expect(getCountdown(new Date(2028, 0, 2))).toMatchObject({ kind: "countdown", eventId: "springBreak" });
  expect(getCountdown(new Date(2028, 2, 13))).toMatchObject({ kind: "celebration", eventId: "springBreak" });
  expect(getCountdown(new Date(2028, 2, 14))).toMatchObject({ kind: "countdown", eventId: "endOfSchoolYear" });
  expect(getCountdown(new Date(2028, 4, 25))).toMatchObject({ kind: "celebration", eventId: "endOfSchoolYear" });
  expect(getCountdown(new Date(2029, 2, 12))).toMatchObject({ kind: "celebration", eventId: "springBreak" });
  expect(getCountdown(new Date(2029, 4, 24))).toMatchObject({ kind: "celebration", eventId: "endOfSchoolYear" });
});

test("the shown identity changes when the event or the celebration window changes", () => {
  expect(shownCountdown(getCountdown(new Date(2026, 11, 27, 14, 7)))).toBe("newYearsEve:4:9:53");
  expect(shownCountdown(getCountdown(new Date(2027, 0, 1, 12, 0)))).toBe("newYearsEve:celebration");
  expect(shownCountdown(getCountdown(new Date(2027, 0, 2, 0, 0)))).toMatch(/^springBreak:/);
});

test("the next tick lands on the next local minute boundary", () => {
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 58, 30, 250))).toBe(29750);
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 58, 59, 999))).toBe(1);
  expect(msUntilNextMinute(new Date(2026, 11, 31, 23, 59, 0, 0))).toBe(60000);
});

test("units pad to two digits", () => {
  expect(padCountdownUnit(0)).toBe("00");
  expect(padCountdownUnit(7)).toBe("07");
  expect(padCountdownUnit(42)).toBe("42");
});
