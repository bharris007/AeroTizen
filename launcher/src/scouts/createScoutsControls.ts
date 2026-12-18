import type { LauncherConfig, RemoteKeyHandler } from "../contracts/launcher";
import type { ScoutsBridge } from "../contracts/scouts";
import type { MutableStore } from "../shared/state/createStore";

import type { ScoutsClient } from "./createScoutsClient";
import {
  allElectivesKey,
  boardCells,
  ELECTIVE_COLUMNS,
  type GridDirection,
  moveBoard,
  moveGrid,
  moveList,
  moveTrail,
  parseAllKey,
  parseElectiveKey,
  parseTileKey,
  parseTrailKey,
  requirementKey,
  SCOUTS_MODE_KEY,
  SOURCE_ADDRESS_KEY,
  SOURCE_KEY,
  SOURCE_TOKEN_KEY,
  tileKey,
} from "./navigation";
import { boardModel, checklistModel, electiveItems } from "./progress";
import { trailModel } from "./trail";

export const SCOUTS_HOLD_MS = 600;
export const SCOUTS_OK_KEY_CODE = 13;
export const SCOUTS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export interface ScoutsTimers {
  clearInterval(id: number): void;
  clearTimeout(id: number): void;
  setInterval(callback: () => void, ms: number): number;
  setTimeout(callback: () => void, ms: number): number;
}

export interface ScoutsUiState {
  readonly adventureId: string | null;
  readonly draftAddress: string;
  readonly draftToken: string;
  readonly open: boolean;
  readonly originYouthIndex: number;
  readonly returnKey: string;
  readonly screen: "board" | "checklist" | "electives" | "source" | "trail";
  readonly selected: string;
  readonly youthId: string | null;
}

export interface ScoutsControls extends ScoutsBridge {
  activate(key: string): void;
  keydown(code: number, event: Pick<KeyboardEvent, "preventDefault">): void;
  keyup(code: number): void;
  setDraft(address: string, token: string): void;
}

const directionFor = (code: number, keys: LauncherConfig["KEY"]): GridDirection | null => {
  if (code === keys.LEFT) {
    return "left";
  }
  if (code === keys.RIGHT) {
    return "right";
  }
  if (code === keys.UP) {
    return "up";
  }
  if (code === keys.DOWN) {
    return "down";
  }
  return null;
};

export const createScoutsControls = ({
  client,
  keys,
  longPressMs,
  now = () => Date.now(),
  timers,
  ui,
}: {
  client: ScoutsClient;
  keys: LauncherConfig["KEY"];
  longPressMs?: number;
  now?: () => number;
  timers: ScoutsTimers;
  ui: MutableStore<ScoutsUiState>;
}): ScoutsControls => {
  const holdMs = longPressMs ?? SCOUTS_HOLD_MS;
  let timer: number | undefined;
  let okPressedAt: number | undefined;
  const stop = () => {
    if (timer !== undefined) {
      timers.clearInterval(timer);
      timer = undefined;
    }
    okPressedAt = undefined;
  };
  const isOk = (code: number) => code === keys.ENTER || code === SCOUTS_OK_KEY_CODE;
  const data = () => client.getSnapshot();
  const showBoard = (selected: string, originYouthIndex: number) => {
    const current = ui.getSnapshot();
    ui.set({
      ...current,
      adventureId: null,
      originYouthIndex,
      returnKey: "",
      screen: "board",
      selected,
      youthId: null,
    });
  };
  const showTrail = (selected: string, originYouthIndex: number) => {
    const current = ui.getSnapshot();
    ui.set({
      ...current,
      adventureId: null,
      originYouthIndex,
      returnKey: "",
      screen: "trail",
      selected,
      youthId: null,
    });
  };
  const toggleMode = () => {
    const current = ui.getSnapshot();
    const snapshot = data();
    if (current.screen === "trail") {
      const trail = parseTrailKey(current.selected);
      const columns = boardModel(snapshot.progress, snapshot.pins);
      const column = columns[current.originYouthIndex] ?? columns[0];
      const selected = trail
        ? tileKey(trail.youthId, trail.adventureId)
        : (column?.required[0]?.key ?? column?.allKey ?? SOURCE_KEY);
      showBoard(selected, current.originYouthIndex);
      return;
    }
    const trails = trailModel(snapshot.progress, snapshot.pins);
    const tile = parseTileKey(current.selected);
    if (tile) {
      const youthIndex = trails.findIndex((item) => item.youthId === tile.youthId);
      const trail = youthIndex >= 0 ? trails[youthIndex] : undefined;
      const match = trail?.waypoints.find((waypoint) => waypoint.adventureId === tile.adventureId);
      if (trail && match) {
        showTrail(match.key, youthIndex);
        return;
      }
    }
    const fromAll = parseAllKey(current.selected);
    const requested = fromAll ? trails.findIndex((item) => item.youthId === fromAll) : current.originYouthIndex;
    const youthIndex = requested >= 0 && requested < trails.length ? requested : 0;
    const trail = trails[youthIndex];
    const rest = trail && trail.restIndex >= 0 ? trail.waypoints[trail.restIndex] : undefined;
    showTrail(rest?.key ?? SCOUTS_MODE_KEY, youthIndex);
  };
  const leaveSource = () => {
    const current = ui.getSnapshot();
    client.setEndpoint(current.draftAddress, current.draftToken);
    showBoard(SOURCE_KEY, current.originYouthIndex);
  };
  const activate = (key: string) => {
    const current = ui.getSnapshot();
    const snapshot = data();
    if (key === SCOUTS_MODE_KEY) {
      toggleMode();
      return;
    }
    const trailStop = parseTrailKey(key);
    if (trailStop) {
      ui.set({
        ...current,
        adventureId: trailStop.adventureId,
        returnKey: key,
        screen: "checklist",
        selected: requirementKey(0),
        youthId: trailStop.youthId,
      });
      return;
    }
    const tile = parseTileKey(key);
    if (tile) {
      ui.set({
        ...current,
        adventureId: tile.adventureId,
        returnKey: key,
        screen: "checklist",
        selected: requirementKey(0),
        youthId: tile.youthId,
      });
      return;
    }
    const youthId = parseAllKey(key);
    if (youthId) {
      const first = electiveItems(snapshot.progress, snapshot.pins, youthId)[0];
      ui.set({
        ...current,
        screen: "electives",
        selected: first?.key ?? key,
        youthId,
      });
      return;
    }
    const elective = parseElectiveKey(key);
    if (elective) {
      ui.set({
        ...current,
        adventureId: elective.adventureId,
        returnKey: key,
        screen: "checklist",
        selected: requirementKey(0),
        youthId: elective.youthId,
      });
      return;
    }
    if (key === SOURCE_KEY) {
      ui.set({
        ...current,
        draftAddress: snapshot.apiBaseUrl,
        draftToken: snapshot.pinsToken,
        screen: "source",
        selected: SOURCE_ADDRESS_KEY,
      });
    }
  };
  const pinTarget = () => {
    const current = ui.getSnapshot();
    if (current.screen === "checklist" && current.youthId && current.adventureId) {
      return { adventureId: current.adventureId, youthId: current.youthId };
    }
    if (current.screen === "electives") {
      const elective = parseElectiveKey(current.selected);
      return elective ? { adventureId: elective.adventureId, youthId: elective.youthId } : null;
    }
    if (current.screen === "board" || current.screen === "trail") {
      const tile = current.screen === "trail" ? parseTrailKey(current.selected) : parseTileKey(current.selected);
      if (!tile) {
        return null;
      }
      const pinned = boardModel(data().progress, data().pins)
        .find((column) => column.youthId === tile.youthId)
        ?.pinned.some((item) => item.adventureId === tile.adventureId);
      return pinned ? tile : null;
    }
    return null;
  };
  const releaseOk = () => {
    if (okPressedAt === undefined) {
      return;
    }
    const elapsed = now() - okPressedAt;
    okPressedAt = undefined;
    const current = ui.getSnapshot();
    if (!current.open || current.screen === "source") {
      return;
    }
    if (elapsed >= holdMs) {
      const target = pinTarget();
      if (target) {
        client.togglePin(target.youthId, target.adventureId);
        return;
      }
    }
    if (current.screen !== "checklist") {
      activate(current.selected);
    }
  };
  return {
    activate,
    close() {
      stop();
      const current = ui.getSnapshot();
      if (current.open) {
        ui.set({ ...current, open: false });
      }
    },
    isOpen: () => ui.getSnapshot().open,
    keydown(code, event) {
      const current = ui.getSnapshot();
      if (!current.open) {
        return;
      }
      const back = code === keys.BACK || code === keys.ESC;
      const ok = isOk(code);
      if (!ok && okPressedAt !== undefined) {
        okPressedAt = undefined;
      }
      const typing = current.screen === "source" && !back && !ok && code !== keys.UP && code !== keys.DOWN;
      if (typing) {
        return;
      }
      event.preventDefault();
      if (current.screen === "source") {
        if (code === keys.UP || code === keys.DOWN) {
          ui.set({
            ...current,
            selected: current.selected === SOURCE_TOKEN_KEY ? SOURCE_ADDRESS_KEY : SOURCE_TOKEN_KEY,
          });
          return;
        }
        if (ok || back) {
          leaveSource();
        }
        return;
      }
      if (ok) {
        if (okPressedAt === undefined) {
          okPressedAt = now();
        }
        return;
      }
      const snapshot = data();
      if (current.screen === "checklist") {
        if (back) {
          const elective = parseElectiveKey(current.returnKey);
          if (elective) {
            ui.set({
              ...current,
              adventureId: null,
              returnKey: "",
              screen: "electives",
              selected: current.returnKey,
              youthId: elective.youthId,
            });
            return;
          }
          if (parseTrailKey(current.returnKey)) {
            const trails = trailModel(snapshot.progress, snapshot.pins);
            const youthIndex = trails.findIndex((item) =>
              item.waypoints.some((waypoint) => waypoint.key === current.returnKey),
            );
            ui.set({
              ...current,
              adventureId: null,
              originYouthIndex: youthIndex >= 0 ? youthIndex : current.originYouthIndex,
              returnKey: "",
              screen: "trail",
              selected: current.returnKey,
              youthId: null,
            });
            return;
          }
          const selected =
            current.youthId && current.adventureId ? tileKey(current.youthId, current.adventureId) : current.selected;
          showBoard(selected, current.originYouthIndex);
          return;
        }
        const model =
          current.youthId && current.adventureId
            ? checklistModel(snapshot.progress, snapshot.pins, current.youthId, current.adventureId)
            : null;
        const direction = directionFor(code, keys);
        if (model && (direction === "up" || direction === "down")) {
          ui.set({
            ...current,
            selected: moveList(
              model.requirements.map((item) => item.key),
              current.selected,
              direction,
            ),
          });
        }
        return;
      }
      if (current.screen === "electives" && current.youthId) {
        if (back) {
          showBoard(allElectivesKey(current.youthId), current.originYouthIndex);
          return;
        }
        const direction = directionFor(code, keys);
        if (direction) {
          const items = electiveItems(snapshot.progress, snapshot.pins, current.youthId).map((item) => item.key);
          ui.set({ ...current, selected: moveGrid(items, current.selected, direction, ELECTIVE_COLUMNS) });
        }
        return;
      }
      if (back) {
        stop();
        ui.set({ ...current, open: false });
        return;
      }
      const direction = directionFor(code, keys);
      if (!direction) {
        return;
      }
      if (current.screen === "trail") {
        const trails = trailModel(snapshot.progress, snapshot.pins);
        const next = moveTrail(
          trails.map((trail) => ({
            keys: trail.waypoints.map((waypoint) => waypoint.key),
            youthId: trail.youthId,
          })),
          current.selected,
          direction,
          current.originYouthIndex,
        );
        ui.set({ ...current, originYouthIndex: next.originYouthIndex, selected: next.selected });
        return;
      }
      const columns = boardModel(snapshot.progress, snapshot.pins);
      if (current.selected === SCOUTS_MODE_KEY) {
        if (direction === "down") {
          const column = columns[current.originYouthIndex] ?? columns[0];
          ui.set({ ...current, selected: column?.allKey ?? SOURCE_KEY });
        }
        return;
      }
      const cells = boardCells(
        columns.map((column) => ({
          allKey: column.allKey,
          pinnedKeys: column.pinned.map((item) => item.key),
          requiredKeys: column.required.map((item) => item.key),
          youthId: column.youthId,
        })),
      );
      const next = moveBoard(cells, current.selected, direction, current.originYouthIndex);
      if (direction === "up" && next.selected === current.selected && current.selected !== SOURCE_KEY) {
        ui.set({ ...current, originYouthIndex: next.originYouthIndex, selected: SCOUTS_MODE_KEY });
        return;
      }
      ui.set({ ...current, originYouthIndex: next.originYouthIndex, selected: next.selected });
    },
    keyup(code) {
      if (isOk(code)) {
        releaseOk();
      }
    },
    open() {
      if (ui.getSnapshot().open) {
        return;
      }
      const snapshot = data();
      const first = trailModel(snapshot.progress, snapshot.pins)[0];
      const rest = first && first.restIndex >= 0 ? first.waypoints[first.restIndex] : undefined;
      ui.set({
        adventureId: null,
        draftAddress: snapshot.apiBaseUrl,
        draftToken: snapshot.pinsToken,
        open: true,
        originYouthIndex: 0,
        returnKey: "",
        screen: "trail",
        selected: rest?.key ?? SCOUTS_MODE_KEY,
        youthId: null,
      });
      void client.refresh();
      timer = timers.setInterval(() => {
        void client.refresh();
      }, SCOUTS_REFRESH_INTERVAL_MS);
    },
    setDraft(address, token) {
      const current = ui.getSnapshot();
      ui.set({ ...current, draftAddress: address, draftToken: token });
    },
    subscribe: ui.subscribe,
  };
};

export const createScoutsKeyHandler = (
  scouts: Pick<ScoutsControls, "isOpen" | "keydown" | "keyup" | "subscribe">,
): RemoteKeyHandler => ({
  isActive: () => scouts.isOpen(),
  keydown: (code, event) => scouts.keydown(code, event),
  keyup: (code) => scouts.keyup(code),
  subscribe: (listener) => scouts.subscribe?.(listener) ?? (() => {}),
});
