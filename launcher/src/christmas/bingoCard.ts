export const BINGO_SIZE = 5;
export const BINGO_SQUARE_COUNT = BINGO_SIZE * BINGO_SIZE;
export const BINGO_FREE_INDEX = 12;

export type BingoDirection = "down" | "left" | "right" | "up";

export interface BingoSquare {
  readonly emoji: string;
  readonly kind: "free" | "movie" | "video";
  /** Display lines for the couch: at most three short lines per square. */
  readonly lines: readonly string[];
}

export interface BingoLine {
  readonly cells: readonly number[];
  readonly id: string;
}

const movie = (emoji: string, ...lines: string[]): BingoSquare => ({ emoji, kind: "movie", lines });
const video = (emoji: string, ...lines: string[]): BingoSquare => ({ emoji, kind: "video", lines });

// Titles are shown as written in every language. The order is fixed so the family
// keeps the same card all season; each row and column mixes movies and videos.
export const BINGO_SQUARES: readonly BingoSquare[] = [
  movie("🧝", "Elf"),
  video("🕯️", "Advent Week 1:", "Hope"),
  movie("🦁", "The Lion, the", "Witch and the", "Wardrobe"),
  video("🧦", "The Real", "Saint Nicholas"),
  movie("🏠", "Home Alone"),

  video("🎶", "The Story of", "Silent Night"),
  movie("🦌", "Rudolph the", "Red-Nosed", "Reindeer"),
  movie("📮", "Klaus"),
  movie("💚", "The Grinch", "(2018)"),
  video("🕊️", "Advent Week 2:", "Peace"),

  movie("🐶", "A Charlie Brown", "Christmas"),
  video("🍬", "Legend of the", "Candy Cane"),
  { emoji: "⭐", kind: "free", lines: [] },
  video("🌟", "The Star of", "Bethlehem"),
  movie("👑", "Prince Caspian"),

  video("😊", "Advent Week 3:", "Joy"),
  movie("⛄", "Frosty the", "Snowman"),
  movie("🎃", "The Nightmare", "Before Christmas"),
  movie("🎅", "Miracle on", "34th Street"),
  movie("🗽", "Home Alone 2"),

  movie("🔔", "It’s a", "Wonderful Life"),
  movie("🐑", "The Star"),
  video("🎄", "History of the", "Christmas Tree"),
  movie("⛵", "The Voyage of", "the Dawn", "Treader"),
  video("❤️", "Advent Week 4:", "Love"),
];

const range = Array.from({ length: BINGO_SIZE }, (_, index) => index);

export const BINGO_LINES: readonly BingoLine[] = [
  ...range.map((row) => ({ id: "row-" + row, cells: range.map((column) => row * BINGO_SIZE + column) })),
  ...range.map((column) => ({ id: "column-" + column, cells: range.map((row) => row * BINGO_SIZE + column) })),
  { id: "diagonal-down", cells: range.map((step) => step * BINGO_SIZE + step) },
  { id: "diagonal-up", cells: range.map((step) => (BINGO_SIZE - 1 - step) * BINGO_SIZE + step) },
];

export const isBingoSquareChecked = (checked: readonly number[], index: number) =>
  index === BINGO_FREE_INDEX || checked.includes(index);

const isToggleable = (index: number) =>
  Number.isInteger(index) && index >= 0 && index < BINGO_SQUARE_COUNT && index !== BINGO_FREE_INDEX;

// Checks stay sorted and unique, so saved and compared values are stable.
export const normalizeBingoChecks = (indices: readonly unknown[]): readonly number[] =>
  indices
    .filter((index): index is number => typeof index === "number" && isToggleable(index))
    .filter((index, position, all) => all.indexOf(index) === position)
    .sort((first, second) => first - second);

export const toggleBingoSquare = (checked: readonly number[], index: number): readonly number[] => {
  if (!isToggleable(index)) {
    return checked;
  }
  return checked.includes(index) ? checked.filter((item) => item !== index) : normalizeBingoChecks([...checked, index]);
};

export const completedBingoLines = (checked: readonly number[]): readonly BingoLine[] =>
  BINGO_LINES.filter((line) => line.cells.every((cell) => isBingoSquareChecked(checked, cell)));

export const isBingoCardFull = (checked: readonly number[]) =>
  BINGO_SQUARES.every((_, index) => isBingoSquareChecked(checked, index));

// Focus stops at the card's edges rather than wrapping, so a held key settles in place.
export const moveBingoFocus = (index: number, direction: BingoDirection) => {
  const row = Math.floor(index / BINGO_SIZE);
  const column = index % BINGO_SIZE;
  const last = BINGO_SIZE - 1;
  if (direction === "left") {
    return column > 0 ? index - 1 : index;
  }
  if (direction === "right") {
    return column < last ? index + 1 : index;
  }
  if (direction === "up") {
    return row > 0 ? index - BINGO_SIZE : index;
  }
  return row < last ? index + BINGO_SIZE : index;
};
