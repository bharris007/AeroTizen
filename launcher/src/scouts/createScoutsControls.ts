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
  parseAllKey,
  parseElectiveKey,
  parseTileKey,
  requirementKey,
  SOURCE_ADDRESS_KEY,
  SOURCE_KEY,
  SOURCE_TOKEN_KEY,
  tileKey,
} from "./navigation";
import { boardModel, checklistModel, electiveItems } from "./progress";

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
  readonly screen: "board" | "checklist" | "electives" | "source";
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
  timers,
  ui,
}: {
  client: ScoutsClient;
  keys: LauncherConfig["KEY"];
  longPressMs?: number;
  timers: ScoutsTimers;
  ui: MutableStore<ScoutsUiState>;
}): ScoutsControls => {
  const holdMs = longPressMs ?? 600;
  let timer: number | undefined;
  let hold: number | undefined;
  let held = false;
  const stop = () => {
    if (timer !== undefined) {
      timers.clearInterval(timer);
      timer = undefined;
    }
    if (hold !== undefined) {
      timers.clearTimeout(hold);
      hold = undefined;
    }
  };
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
  const leaveSource = () => {
    const current = ui.getSnapshot();
    client.setEndpoint(current.draftAddress, current.draftToken);
    showBoard(SOURCE_KEY, current.originYouthIndex);
  };
  const activate = (key: string) => {
    const current = ui.getSnapshot();
    const snapshot = data();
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
      if (code !== keys.ENTER && hold !== undefined) {
        timers.clearTimeout(hold);
        hold = undefined;
      }
      const typing =
        current.screen === "source" && !back && code !== keys.ENTER && code !== keys.UP && code !== keys.DOWN;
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
        if (code === keys.ENTER || back) {
          leaveSource();
        }
        return;
      }
      const snapshot = data();
      if (current.screen === "checklist") {
        if (code === keys.ENTER) {
          if (hold !== undefined) {
            return;
          }
          hold = timers.setTimeout(() => {
            hold = undefined;
            held = true;
            const latest = ui.getSnapshot();
            if (latest.screen === "checklist" && latest.youthId && latest.adventureId) {
              client.togglePin(latest.youthId, latest.adventureId);
            }
          }, holdMs);
          return;
        }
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
        if (code === keys.ENTER) {
          if (hold !== undefined) {
            return;
          }
          const key = current.selected;
          hold = timers.setTimeout(() => {
            hold = undefined;
            held = true;
            const elective = parseElectiveKey(key);
            if (elective && ui.getSnapshot().screen === "electives") {
              client.togglePin(elective.youthId, elective.adventureId);
            }
          }, holdMs);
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
      if (code === keys.ENTER) {
        activate(current.selected);
        return;
      }
      const direction = directionFor(code, keys);
      if (!direction) {
        return;
      }
      const columns = boardModel(snapshot.progress, snapshot.pins);
      const cells = boardCells(
        columns.map((column) => ({
          allKey: column.allKey,
          pinnedKeys: column.pinned.map((item) => item.key),
          requiredKeys: column.required.map((item) => item.key),
          youthId: column.youthId,
        })),
      );
      const next = moveBoard(cells, current.selected, direction, current.originYouthIndex);
      ui.set({ ...current, originYouthIndex: next.originYouthIndex, selected: next.selected });
    },
    keyup(code) {
      if (code !== keys.ENTER) {
        return;
      }
      const wasHeld = held;
      held = false;
      if (hold === undefined) {
        return;
      }
      timers.clearTimeout(hold);
      hold = undefined;
      if (wasHeld) {
        return;
      }
      const current = ui.getSnapshot();
      if (current.open && current.screen === "electives") {
        activate(current.selected);
      }
    },
    open() {
      if (ui.getSnapshot().open) {
        return;
      }
      const snapshot = data();
      const first = boardModel(snapshot.progress, snapshot.pins)[0];
      ui.set({
        adventureId: null,
        draftAddress: snapshot.apiBaseUrl,
        draftToken: snapshot.pinsToken,
        open: true,
        originYouthIndex: 0,
        returnKey: "",
        screen: "board",
        selected: first?.required[0]?.key ?? first?.allKey ?? SOURCE_KEY,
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
