import { expect, test } from "vitest";

import { activeRank, boardModel, checklistModel, rankFinished } from "./progress";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

test("the working rank skips an awarded rank and counts finished electives", () => {
  const huck = SCOUTS_SEED_PROGRESS.youth[0];
  const jonah = SCOUTS_SEED_PROGRESS.youth[1];
  expect(huck.ranks[0].rankName).toBe("Webelos");
  expect(rankFinished(huck.ranks[0])).toBe(true);
  expect(activeRank(huck)?.rankName).toBe("Arrow of Light");
  expect(activeRank(jonah)?.rankName).toBe("Bear");

  const columns = boardModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS);
  expect(columns.map((column) => column.firstName)).toEqual(["Huck", "Jonah"]);
  expect(columns[0].electiveDone).toBe(1);
  expect(columns[0].electiveRequired).toBe(2);
  expect(columns[0].pinned.map((item) => item.name)).toEqual(["Cycling", "Knife Safety"]);
  expect(columns[1].electiveDone).toBe(0);
  expect(columns[1].pinned.map((item) => item.name)).toEqual(["Bears on Bikes"]);
  expect(columns[0].percentCompleted).toBe(0.25);
});

test("the board lists every pinned elective, past the two the rank requires", () => {
  const pins = {
    schemaVersion: 1 as const,
    youth: [
      {
        adventureIds: ["154", "160", "aol-archery", "aol-bb-gun", "aol-fishing"],
        youthId: "14440047",
      },
    ],
  };
  const huck = boardModel(SCOUTS_SEED_PROGRESS, pins)[0];
  expect(huck.pinned.map((item) => item.adventureId)).toEqual([
    "154",
    "160",
    "aol-archery",
    "aol-bb-gun",
    "aol-fishing",
  ]);
  expect(huck.pinnedCount).toBe(5);
});

test("a checklist keeps requirement text and treats hidden adventures as placeholders", () => {
  const bikes = checklistModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS, "14440049", "118");
  expect(bikes?.name).toBe("Bears on Bikes");
  expect(bikes?.requirements[0].requirementName).toBe("Show how to properly wear a bicycle helmet.");
  expect(bikes?.requirements[4]).toMatchObject({ dateCompleted: "2026-11-27", status: "Completed" });
  expect(bikes?.hidden).toBe(false);
  expect(bikes?.pending).toBe(false);

  const archery = checklistModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS, "14440047", "aol-archery");
  expect(archery?.hidden).toBe(true);
  expect(archery?.requirements).toEqual([]);

  const cycling = checklistModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS, "14440047", "154");
  expect(cycling?.pending).toBe(true);
});

test("an awarded current rank gives way to the next rank in the list", () => {
  const progress = {
    schemaVersion: 1 as const,
    syncStatus: "ok" as const,
    syncedAt: "2026-11-29T00:00:00.000Z",
    youth: [
      {
        firstName: "Jonah",
        ranks: [
          { ...SCOUTS_SEED_PROGRESS.youth[1].ranks[1], percentCompleted: 1, status: "Awarded" as const },
          {
            adventures: [],
            electivesRequired: 2,
            percentCompleted: 0,
            rankId: "webelos",
            rankName: "Webelos",
            status: "NotStarted" as const,
          },
        ],
        youthId: "14440049",
      },
    ],
  };
  expect(activeRank(progress.youth[0])?.rankName).toBe("Webelos");
});
