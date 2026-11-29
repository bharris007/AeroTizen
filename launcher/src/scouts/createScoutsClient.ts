import type { Store } from "../shared/state/createStore";
import { createStore } from "../shared/state/createStore";

import { BUILD_SCOUTS_PINS_TOKEN } from "./buildToken";
import { effectivePinsToken, parseCache, SCOUTS_CACHE_KEY, type ScoutsStorage, serializeCache } from "./cache";
import type { ScoutsPins, ScoutsProgress } from "./model";
import { cleanApiBaseUrl, normalizePins, normalizeProgress } from "./normalize";
import { togglePin } from "./pins";
import type { JsonResult, ScoutsRequestOptions } from "./request";

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

export interface ScoutsClientSnapshot {
  readonly apiBaseUrl: string;
  readonly offline: boolean;
  readonly pins: ScoutsPins;
  readonly pinsToken: string;
  readonly progress: ScoutsProgress;
}

export interface ScoutsClient extends Store<ScoutsClientSnapshot> {
  dispose(): void;
  refresh(): Promise<void>;
  setEndpoint(apiBaseUrl: string, pinsToken: string): void;
  togglePin(youthId: string, adventureId: string): void;
}

export const createScoutsClient = ({
  request,
  storage,
}: {
  request(options: ScoutsRequestOptions): Promise<JsonResult | null>;
  storage: ScoutsStorage;
}): ScoutsClient => {
  const cached = parseCache(storage.getItem(SCOUTS_CACHE_KEY));
  const state = createStore<ScoutsClientSnapshot>({ ...cached, offline: false });
  let generation = 0;
  let pinRevision = 0;
  const save = (snapshot: ScoutsClientSnapshot) => {
    try {
      storage.setItem(
        SCOUTS_CACHE_KEY,
        serializeCache({
          apiBaseUrl: snapshot.apiBaseUrl,
          pins: snapshot.pins,
          pinsToken: snapshot.pinsToken,
          progress: snapshot.progress,
        }),
      );
    } catch {
      // A full TV store keeps the in-memory copy.
    }
  };
  const publish = (snapshot: ScoutsClientSnapshot) => {
    state.set(snapshot);
    save(snapshot);
  };
  const refresh = async () => {
    const refreshId = ++generation;
    const seenPins = pinRevision;
    const snapshot = state.getSnapshot();
    const result = await request({ method: "GET", url: snapshot.apiBaseUrl + "/api/scouts" });
    if (refreshId !== generation) {
      return;
    }
    const body = result && result.status === 200 ? record(result.body) : null;
    const progress = body ? normalizeProgress(body.progress) : null;
    const pins = body ? normalizePins(body.pins) : null;
    const latest = state.getSnapshot();
    if (!progress || !pins) {
      state.set({ ...latest, offline: true });
      return;
    }
    publish({
      ...latest,
      offline: false,
      pins: seenPins === pinRevision ? pins : latest.pins,
      progress,
    });
  };
  return {
    getSnapshot: state.getSnapshot,
    subscribe: state.subscribe,
    dispose() {
      generation += 1;
      pinRevision += 1;
    },
    refresh,
    setEndpoint(apiBaseUrl, pinsToken) {
      const snapshot = state.getSnapshot();
      publish({
        ...snapshot,
        apiBaseUrl: cleanApiBaseUrl(apiBaseUrl, snapshot.apiBaseUrl),
        pinsToken: effectivePinsToken(pinsToken, BUILD_SCOUTS_PINS_TOKEN),
      });
      void refresh();
    },
    togglePin(youthId, adventureId) {
      const write = ++pinRevision;
      const snapshot = state.getSnapshot();
      const pins = togglePin(snapshot.pins, youthId, adventureId);
      publish({ ...snapshot, pins });
      if (!snapshot.pinsToken) {
        return;
      }
      void request({
        body: JSON.stringify(pins),
        method: "PUT",
        token: snapshot.pinsToken,
        url: snapshot.apiBaseUrl + "/api/scouts/pins",
      }).then((result) => {
        if (write !== pinRevision || !result || result.status !== 200) {
          return;
        }
        const saved = normalizePins(result.body);
        if (!saved) {
          return;
        }
        publish({ ...state.getSnapshot(), pins: saved });
      });
    },
  };
};
