import type { HomeBridge, RemoteKeyHandler, SettingsBridge } from "../contracts/launcher";
import { createInputScope } from "../shared/input/createInputScope";

interface KeyTargets {
  christmas: RemoteKeyHandler;
  eagle: RemoteKeyHandler;
  fireplace: RemoteKeyHandler;
  home: Pick<HomeBridge, "inputScope">;
  inputs: RemoteKeyHandler;
  scouts: RemoteKeyHandler;
  settings: Pick<SettingsBridge, "inputScope">;
  trailer: RemoteKeyHandler;
}

// Existing screen controllers remain adapters while their controls adopt scoped actions.
export const createLauncherInputScopes = ({
  christmas,
  eagle,
  fireplace,
  home,
  inputs,
  scouts,
  settings,
  trailer,
}: KeyTargets) => {
  const overlay = (handler: RemoteKeyHandler) =>
    createInputScope({
      isActive: handler.isActive,
      subscribe: handler.subscribe,
      handle(event) {
        if (event.phase === "down") {
          handler.keydown(event.code, event.nativeEvent);
        } else {
          handler.keyup?.(event.code);
        }
        return "native";
      },
    });
  return [
    overlay(eagle),
    overlay(trailer),
    overlay(scouts),
    overlay(christmas),
    overlay(fireplace),
    overlay(inputs),
    settings.inputScope,
    home.inputScope,
  ];
};
