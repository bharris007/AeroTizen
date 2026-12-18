import { expect, test } from "vitest";

import {
  boardCells,
  moveBoard,
  moveGrid,
  moveList,
  moveTrail,
  moveTrailDetail,
  SCOUTS_MODE_KEY,
  tileKey,
  trailPaneKey,
} from "./navigation";
import { boardModel } from "./progress";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

const layout = () => {
  const columns = boardModel(SCOUTS_SEED_PROGRESS, SCOUTS_SEED_PINS);
  const cells = boardCells(
    columns.map((column) => ({
      allKey: column.allKey,
      pinnedKeys: column.pinned.map((item) => item.key),
      requiredKeys: column.required.map((item) => item.key),
      youthId: column.youthId,
    })),
  );
  return { cells, columns };
};

test("remote movement crosses from Huck to Jonah and returns from the source row", () => {
  const { cells, columns } = layout();
  let cursor = { originYouthIndex: 0, selected: columns[0].required[0].key };
  const step = (direction: "down" | "left" | "right" | "up") => {
    cursor = moveBoard(cells, cursor.selected, direction, cursor.originYouthIndex);
  };
  step("left");
  expect(cursor.selected).toBe(columns[0].required[0].key);
  step("up");
  expect(cursor.selected).toBe(columns[0].allKey);
  step("down");
  expect(cursor.selected).toBe(columns[0].required[1].key);
  cursor = { originYouthIndex: 0, selected: columns[0].required[0].key };
  step("right");
  step("right");
  expect(cursor.selected).toBe(columns[1].required[0].key);
  step("down");
  step("down");
  step("down");
  expect(cursor.selected).toBe(tileKey("14440049", "118"));
  step("right");
  expect(cursor.selected).toBe(tileKey("14440049", "118"));
  step("down");
  expect(cursor.selected).toBe("source");
  step("up");
  expect(cursor.selected).toBe(tileKey("14440049", "118"));
});

test("more than two pinned electives continue on later rows", () => {
  const cells = boardCells([
    {
      allKey: "all",
      pinnedKeys: ["a", "b", "c", "d", "e"],
      requiredKeys: ["r1", "r2"],
      youthId: "1",
    },
  ]);
  expect(moveBoard(cells, "a", "down", 0).selected).toBe("c");
  expect(moveBoard(cells, "c", "down", 0).selected).toBe("e");
  expect(moveBoard(cells, "e", "down", 0).selected).toBe("source");
});

test("trail focus starts on a pane, drops onto the hiker's adventure, and crosses scouts", () => {
  const columns = [
    { entryKey: "a1", keys: ["a0", "a1", "a2"], youthId: "huck" },
    { entryKey: "b0", keys: ["b0", "b1"], youthId: "jonah" },
  ];
  let cursor = { originYouthIndex: 0, selected: trailPaneKey("huck") };
  const step = (direction: "down" | "left" | "right" | "up") => {
    cursor = moveTrail(columns, cursor.selected, direction, cursor.originYouthIndex);
  };
  step("left");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: trailPaneKey("huck") });
  step("right");
  expect(cursor).toEqual({ originYouthIndex: 1, selected: trailPaneKey("jonah") });
  step("up");
  expect(cursor).toEqual({ originYouthIndex: 1, selected: SCOUTS_MODE_KEY });
  step("down");
  expect(cursor).toEqual({ originYouthIndex: 1, selected: trailPaneKey("jonah") });
  step("left");
  step("up");
  expect(cursor.selected).toBe(SCOUTS_MODE_KEY);
  step("down");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: trailPaneKey("huck") });
  step("down");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: "a1" });
  step("down");
  expect(cursor.selected).toBe("a0");
  step("down");
  expect(cursor.selected).toBe("a0");
  step("up");
  step("up");
  step("up");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: trailPaneKey("huck") });
  step("down");
  step("right");
  expect(cursor).toEqual({ originYouthIndex: 1, selected: "b1" });
  step("left");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: "a1" });
  step("up");
  step("up");
  expect(cursor).toEqual({ originYouthIndex: 0, selected: trailPaneKey("huck") });
});

test("full-screen trail movement stays on one scout and stops at the ends", () => {
  expect(moveTrailDetail(["a0", "a1", "a2"], "a1", "up")).toBe("a2");
  expect(moveTrailDetail(["a0", "a1", "a2"], "a2", "up")).toBe("a2");
  expect(moveTrailDetail(["a0", "a1", "a2"], "a0", "down")).toBe("a0");
  expect(moveTrailDetail([], "a0", "down")).toBe("a0");
});

test("elective and requirement lists stop at their edges", () => {
  expect(moveGrid(["a", "b", "c", "d", "e"], "b", "right", 4)).toBe("c");
  expect(moveGrid(["a", "b", "c", "d", "e"], "d", "right", 4)).toBe("d");
  expect(moveGrid(["a", "b", "c", "d", "e"], "a", "down", 4)).toBe("e");
  expect(moveList(["one", "two"], "two", "down")).toBe("two");
  expect(moveList(["one", "two"], "two", "up")).toBe("one");
});
