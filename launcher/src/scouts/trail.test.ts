import { expect, test } from "vitest";

import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";
import { trailModel } from "./trail";

test("each trail lists required and pinned adventures once, completed first", () => {
  const [huck, jonah] = trailModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS);
  expect(huck.waypoints.map((waypoint) => waypoint.name)).toEqual([
    "Outdoor Adventurer",
    "Citizenship",
    "Knife Safety",
    "Bobcat (AOL)",
    "Personal Fitness",
    "Cycling",
    "First Aid",
    "Duty to God",
  ]);
  expect(huck.waypoints.map((waypoint) => waypoint.band)).toEqual([
    "complete",
    "complete",
    "complete",
    "progress",
    "progress",
    "progress",
    "upcoming",
    "upcoming",
  ]);
  expect(huck.restIndex).toBe(3);
  expect(huck.waypoints[huck.restIndex].adventureId).toBe("151");
  expect(new Set(huck.waypoints.map((waypoint) => waypoint.adventureId)).size).toBe(huck.waypoints.length);
  expect(huck.waypoints.some((waypoint) => waypoint.name === "Archery")).toBe(false);
  expect(jonah.waypoints.map((waypoint) => waypoint.adventureId)).toEqual([
    "115",
    "bear-strong",
    "119",
    "118",
    "bear-paws-for-action",
    "bear-standing-tall",
    "bear-fellowship",
  ]);
  expect(jonah.restIndex).toBe(2);
  expect(jonah.requiredDone).toBe(2);
  expect(jonah.electiveDone).toBe(0);
});

test("a pinned id that repeats, or names a required adventure, is not listed twice", () => {
  const pins = {
    schemaVersion: 1 as const,
    youth: [{ adventureIds: ["154", "154", "151"], youthId: "14440047" }],
  };
  const huck = trailModel(SCOUTS_SEED_PROGRESS, pins)[0];
  expect(huck.waypoints.filter((waypoint) => waypoint.adventureId === "154")).toHaveLength(1);
  expect(huck.waypoints.filter((waypoint) => waypoint.adventureId === "151")).toHaveLength(1);
  expect(huck.waypoints.find((waypoint) => waypoint.adventureId === "160")).toBeUndefined();
});
