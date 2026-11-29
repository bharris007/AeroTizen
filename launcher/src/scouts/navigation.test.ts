import { expect, test } from "vitest";

import { boardCells, moveBoard, moveGrid, moveList, tileKey } from "./navigation";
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

test("elective and requirement lists stop at their edges", () => {
  expect(moveGrid(["a", "b", "c", "d", "e"], "b", "right", 4)).toBe("c");
  expect(moveGrid(["a", "b", "c", "d", "e"], "d", "right", 4)).toBe("d");
  expect(moveGrid(["a", "b", "c", "d", "e"], "a", "down", 4)).toBe("e");
  expect(moveList(["one", "two"], "two", "down")).toBe("two");
  expect(moveList(["one", "two"], "two", "up")).toBe("one");
});
