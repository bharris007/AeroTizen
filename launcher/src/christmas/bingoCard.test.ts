import { expect, test } from "vitest";

import {
  BINGO_FREE_INDEX,
  BINGO_SIZE,
  BINGO_SQUARES,
  completedBingoLines,
  isBingoCardFull,
  moveBingoFocus,
  toggleBingoSquare,
} from "./bingoCard";

const ids = (checked: readonly number[]) => completedBingoLines(checked).map((line) => line.id);

test("the card holds the 15 movies and 9 videos around a FREE centre, mixed in every row and column", () => {
  expect(BINGO_SQUARES[BINGO_FREE_INDEX].kind).toBe("free");
  expect(BINGO_SQUARES.filter((square) => square.kind === "movie")).toHaveLength(15);
  expect(BINGO_SQUARES.filter((square) => square.kind === "video")).toHaveLength(9);
  expect(BINGO_SQUARES.every((square) => square.lines.length <= 3)).toBe(true);
  const names = BINGO_SQUARES.map((square) => square.lines.join(" "));
  expect(new Set(names).size).toBe(names.length);
  for (let step = 0; step < BINGO_SIZE; step++) {
    const row = BINGO_SQUARES.slice(step * BINGO_SIZE, (step + 1) * BINGO_SIZE).map((square) => square.kind);
    const column = BINGO_SQUARES.filter((_, index) => index % BINGO_SIZE === step).map((square) => square.kind);
    expect(row).toEqual(expect.arrayContaining(["movie", "video"]));
    expect(column).toEqual(expect.arrayContaining(["movie", "video"]));
  }
});

test("OK toggles a square on and off without changing the previous checks, and FREE cannot be unchecked", () => {
  const before: readonly number[] = [7, 3];
  const checked = toggleBingoSquare(before, 5);
  expect(checked).toEqual([3, 5, 7]);
  expect(before).toEqual([7, 3]);
  expect(toggleBingoSquare(checked, 5)).toEqual([3, 7]);
  expect(toggleBingoSquare(checked, BINGO_FREE_INDEX)).toBe(checked);
});

test("rows, columns and both diagonals complete with FREE counting toward the middle lines", () => {
  expect(ids([0, 1, 2, 3])).toEqual([]);
  expect(ids([0, 1, 2, 3, 4])).toEqual(["row-0"]);
  expect(ids([10, 11, 13, 14])).toEqual(["row-2"]);
  expect(ids([2, 7, 17, 22])).toEqual(["column-2"]);
  expect(ids([0, 6, 18, 24])).toEqual(["diagonal-down"]);
  expect(ids([4, 8, 16, 20])).toEqual(["diagonal-up"]);
  expect(ids([0, 6, 18, 24, 1, 2, 3, 4])).toEqual(["row-0", "diagonal-down"]);
});

test("only a card with every square checked is full, and it completes all twelve lines", () => {
  const all = BINGO_SQUARES.map((_, index) => index).filter((index) => index !== BINGO_FREE_INDEX);
  expect(isBingoCardFull(all.slice(1))).toBe(false);
  expect(isBingoCardFull(all)).toBe(true);
  expect(completedBingoLines(all)).toHaveLength(12);
});

test("focus moves one square at a time and stops at the card's edges", () => {
  expect(moveBingoFocus(0, "left")).toBe(0);
  expect(moveBingoFocus(0, "up")).toBe(0);
  expect(moveBingoFocus(0, "right")).toBe(1);
  expect(moveBingoFocus(0, "down")).toBe(5);
  expect(moveBingoFocus(4, "right")).toBe(4);
  expect(moveBingoFocus(24, "down")).toBe(24);
  expect(moveBingoFocus(12, "up")).toBe(7);
});
