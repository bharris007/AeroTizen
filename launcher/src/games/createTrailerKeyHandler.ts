import type { LauncherConfig, RemoteKeyHandler } from "../contracts/launcher";
import type { TrailerControls } from "../contracts/trailer";

type TrailerKeys = Pick<LauncherConfig["KEY"], "BACK" | "ESC">;

export const createTrailerKeyHandler = (keys: TrailerKeys, trailer: TrailerControls): RemoteKeyHandler => ({
  isActive: () => trailer.isOpen(),
  subscribe: (listener) => trailer.subscribe?.(listener) ?? (() => {}),
  keydown(code, event) {
    // The trailer is a full-screen view: no remote key reaches Home underneath, and Back leaves it.
    event.preventDefault();
    if (code === keys.BACK || code === keys.ESC) {
      trailer.close();
    }
  },
});
