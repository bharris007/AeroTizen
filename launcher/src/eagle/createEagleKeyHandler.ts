import type { EagleControls } from "../contracts/eagle";
import type { LauncherConfig, RemoteKeyHandler } from "../contracts/launcher";

type EagleKeys = Pick<LauncherConfig["KEY"], "BACK" | "ESC">;

export const createEagleKeyHandler = (keys: EagleKeys, eagle: EagleControls): RemoteKeyHandler => ({
  isActive: () => eagle.isOpen(),
  subscribe: (listener) => eagle.subscribe?.(listener) ?? (() => {}),
  keydown(code, event) {
    // The stream is a full-screen view: no remote key reaches Home underneath, and Back leaves it.
    event.preventDefault();
    if (code === keys.BACK || code === keys.ESC) {
      eagle.close();
    }
  },
});
