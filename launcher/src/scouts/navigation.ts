export const ELECTIVE_COLUMNS = 4;
export const SCOUTS_MODE_KEY = "scouts-mode";
export const SOURCE_ADDRESS_KEY = "source-address";
export const SOURCE_KEY = "source";
export const SOURCE_TOKEN_KEY = "source-token";
export const TILE_COLUMNS = 2;

export interface NavCell {
  readonly column: number;
  readonly key: string;
  readonly row: number;
  readonly youthIndex: number;
}

export interface BoardColumn {
  readonly allKey: string;
  readonly pinnedKeys: readonly string[];
  readonly requiredKeys: readonly string[];
  readonly youthId: string;
}

export interface TrailColumn {
  readonly entryKey: string;
  readonly keys: readonly string[];
  readonly youthId: string;
}

export type GridDirection = "down" | "left" | "right" | "up";

export const tileKey = (youthId: string, adventureId: string) => "tile:" + youthId + ":" + adventureId;
export const trailKey = (youthId: string, adventureId: string) => "trail:" + youthId + ":" + adventureId;
export const trailPaneKey = (youthId: string) => "pane:" + youthId;
export const allElectivesKey = (youthId: string) => "all:" + youthId;
export const electiveKey = (youthId: string, adventureId: string) => "elective:" + youthId + ":" + adventureId;
export const requirementKey = (index: number) => "requirement:" + String(index);

const splitKey = (prefix: string, key: string) => {
  if (!key.startsWith(prefix)) {
    return null;
  }
  const rest = key.slice(prefix.length);
  const split = rest.indexOf(":");
  if (split <= 0 || split === rest.length - 1) {
    return null;
  }
  return { adventureId: rest.slice(split + 1), youthId: rest.slice(0, split) };
};

export const parseTileKey = (key: string) => splitKey("tile:", key);
export const parseTrailKey = (key: string) => splitKey("trail:", key);
export const parseTrailPaneKey = (key: string) => (key.startsWith("pane:") && key.length > 5 ? key.slice(5) : null);
export const parseElectiveKey = (key: string) => splitKey("elective:", key);
export const parseAllKey = (key: string) => (key.startsWith("all:") && key.length > 4 ? key.slice(4) : null);

export const boardCells = (columns: readonly BoardColumn[]): readonly NavCell[] => {
  let requiredRows = 1;
  for (const column of columns) {
    requiredRows = Math.max(requiredRows, Math.ceil(column.requiredKeys.length / TILE_COLUMNS));
  }
  const cells: NavCell[] = [];
  const firstAdventureRow = 1;
  columns.forEach((column, youthIndex) => {
    cells.push({
      column: TILE_COLUMNS - 1,
      key: column.allKey,
      row: 0,
      youthIndex,
    });
    column.requiredKeys.forEach((key, index) => {
      cells.push({
        column: index % TILE_COLUMNS,
        key,
        row: firstAdventureRow + Math.floor(index / TILE_COLUMNS),
        youthIndex,
      });
    });
    column.pinnedKeys.forEach((key, index) => {
      cells.push({
        column: index % TILE_COLUMNS,
        key,
        row: firstAdventureRow + requiredRows + Math.floor(index / TILE_COLUMNS),
        youthIndex,
      });
    });
  });
  let lastRow = requiredRows;
  for (const cell of cells) {
    if (cell.row > lastRow) {
      lastRow = cell.row;
    }
  }
  cells.push({ column: 0, key: SOURCE_KEY, row: lastRow + 1, youthIndex: 0 });
  return cells;
};

const nearest = (cells: readonly NavCell[], column: number) =>
  cells.reduce((best, cell) => (Math.abs(cell.column - column) < Math.abs(best.column - column) ? cell : best));

export const moveBoard = (
  cells: readonly NavCell[],
  selected: string,
  direction: GridDirection,
  originYouthIndex: number,
): { readonly originYouthIndex: number; readonly selected: string } => {
  const current = cells.find((cell) => cell.key === selected) ?? cells[0];
  if (!current) {
    return { originYouthIndex, selected };
  }
  if (direction === "left" || direction === "right") {
    if (current.key === SOURCE_KEY) {
      return { originYouthIndex, selected: current.key };
    }
    const row = cells
      .filter((cell) => cell.row === current.row && cell.key !== SOURCE_KEY)
      .slice()
      .sort((first, second) => first.youthIndex - second.youthIndex || first.column - second.column);
    const index = row.findIndex((cell) => cell.key === current.key);
    const next = row[index + (direction === "left" ? -1 : 1)];
    return next
      ? { originYouthIndex: next.youthIndex, selected: next.key }
      : { originYouthIndex: current.youthIndex, selected: current.key };
  }
  const youthIndex = current.key === SOURCE_KEY ? originYouthIndex : current.youthIndex;
  const columnRows = cells
    .filter((cell) => cell.youthIndex === youthIndex)
    .map((cell) => cell.row)
    .filter((row, index, rows) => rows.indexOf(row) === index)
    .sort((first, second) => first - second);
  const source = cells.find((cell) => cell.key === SOURCE_KEY);
  const sourceRow = source?.row ?? columnRows[columnRows.length - 1] + 1;
  const rows = columnRows.concat(sourceRow);
  const currentRow = current.key === SOURCE_KEY ? sourceRow : current.row;
  const nextRow =
    direction === "up"
      ? rows
          .slice()
          .reverse()
          .find((row) => row < currentRow)
      : rows.find((row) => row > currentRow);
  if (nextRow === undefined) {
    return { originYouthIndex: youthIndex, selected: current.key };
  }
  if (nextRow === sourceRow) {
    return { originYouthIndex: youthIndex, selected: SOURCE_KEY };
  }
  const next = nearest(
    cells.filter((cell) => cell.youthIndex === youthIndex && cell.row === nextRow),
    current.column,
  );
  return { originYouthIndex: youthIndex, selected: next.key };
};

export const moveGrid = (keys: readonly string[], selected: string, direction: GridDirection, columns: number) => {
  if (keys.length === 0) {
    return selected;
  }
  const index = Math.max(0, keys.indexOf(selected));
  const row = Math.floor(index / columns);
  const column = index % columns;
  const lastRow = Math.floor((keys.length - 1) / columns);
  if (direction === "left" || direction === "right") {
    const next = index + (direction === "left" ? -1 : 1);
    return next >= 0 && Math.floor(next / columns) === row && keys[next] ? keys[next] : keys[index];
  }
  const nextRow = row + (direction === "up" ? -1 : 1);
  if (nextRow < 0 || nextRow > lastRow) {
    return keys[index];
  }
  const nextIndex = Math.min(keys.length - 1, nextRow * columns + column);
  return keys[nextIndex];
};

const clampIndex = (index: number, length: number) => Math.min(Math.max(index, 0), length - 1);

const paneKeyFor = (column: TrailColumn | undefined) => (column ? trailPaneKey(column.youthId) : SCOUTS_MODE_KEY);

// Two-pane trail focus. Pane level moves between scouts, up to the Cards/Trail
// toggle, and down onto the hiker's adventure. Adventure selection walks that
// trail; Up from the summit returns to the pane, and Left/Right keeps altitude.
export const moveTrail = (
  columns: readonly TrailColumn[],
  selected: string,
  direction: GridDirection,
  originYouthIndex: number,
): { readonly originYouthIndex: number; readonly selected: string } => {
  if (columns.length === 0) {
    return { originYouthIndex, selected };
  }
  const origin = clampIndex(originYouthIndex, columns.length);
  if (selected === SCOUTS_MODE_KEY) {
    if (direction !== "down") {
      return { originYouthIndex: origin, selected };
    }
    return { originYouthIndex: origin, selected: paneKeyFor(columns[origin]) };
  }
  const paneYouth = parseTrailPaneKey(selected);
  if (paneYouth !== null) {
    const found = columns.findIndex((column) => column.youthId === paneYouth);
    const youthIndex = found >= 0 ? found : origin;
    if (direction === "up") {
      return { originYouthIndex: youthIndex, selected: SCOUTS_MODE_KEY };
    }
    if (direction === "down") {
      const entry = columns[youthIndex]?.entryKey;
      return entry
        ? { originYouthIndex: youthIndex, selected: entry }
        : { originYouthIndex: youthIndex, selected: paneKeyFor(columns[youthIndex]) };
    }
    const nextYouth = youthIndex + (direction === "left" ? -1 : 1);
    if (nextYouth < 0 || nextYouth >= columns.length) {
      return { originYouthIndex: youthIndex, selected: paneKeyFor(columns[youthIndex]) };
    }
    return { originYouthIndex: nextYouth, selected: paneKeyFor(columns[nextYouth]) };
  }
  let youthIndex = -1;
  let index = -1;
  for (let columnIndex = 0; columnIndex < columns.length; columnIndex += 1) {
    const found = columns[columnIndex]?.keys.indexOf(selected) ?? -1;
    if (found >= 0) {
      youthIndex = columnIndex;
      index = found;
      break;
    }
  }
  if (youthIndex < 0) {
    return { originYouthIndex: origin, selected: paneKeyFor(columns[origin]) };
  }
  const keys = columns[youthIndex]?.keys ?? [];
  if (direction === "up") {
    if (index >= keys.length - 1) {
      return { originYouthIndex: youthIndex, selected: paneKeyFor(columns[youthIndex]) };
    }
    return { originYouthIndex: youthIndex, selected: keys[index + 1] ?? selected };
  }
  if (direction === "down") {
    if (index <= 0) {
      return { originYouthIndex: youthIndex, selected };
    }
    return { originYouthIndex: youthIndex, selected: keys[index - 1] ?? selected };
  }
  const nextYouth = youthIndex + (direction === "left" ? -1 : 1);
  if (nextYouth < 0 || nextYouth >= columns.length) {
    return { originYouthIndex: youthIndex, selected };
  }
  const nextKeys = columns[nextYouth]?.keys ?? [];
  if (nextKeys.length === 0) {
    return { originYouthIndex: nextYouth, selected: paneKeyFor(columns[nextYouth]) };
  }
  return { originYouthIndex: nextYouth, selected: nextKeys[Math.min(index, nextKeys.length - 1)] ?? selected };
};

// Full-screen trail focus stays on one scout and stops at the ends of the path.
export const moveTrailDetail = (keys: readonly string[], selected: string, direction: "down" | "up") => {
  if (keys.length === 0) {
    return selected;
  }
  const found = keys.indexOf(selected);
  const index = found >= 0 ? found : 0;
  const next = index + (direction === "up" ? 1 : -1);
  if (next < 0 || next >= keys.length) {
    return keys[index] ?? selected;
  }
  return keys[next] ?? selected;
};

export const moveList = (keys: readonly string[], selected: string, direction: "down" | "up") => {
  if (keys.length === 0) {
    return selected;
  }
  const index = Math.max(0, keys.indexOf(selected));
  const next = keys[index + (direction === "up" ? -1 : 1)];
  return next ?? keys[index];
};
