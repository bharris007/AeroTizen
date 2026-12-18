import { render } from "preact";

import type { LauncherConfig } from "../contracts/launcher";
import type { Translate } from "../shared/i18n/createTranslations";
import { createStore } from "../shared/state/createStore";

import type { ScoutsStorage } from "./cache";
import { createScoutsClient, type ScoutsClient } from "./createScoutsClient";
import { createScoutsControls, type ScoutsTimers, type ScoutsUiState } from "./createScoutsControls";
import { requestJson, type ScoutsRequestOptions } from "./request";
import { ScoutsView } from "./ScoutsView/ScoutsView";

const closed = (address: string, token: string): ScoutsUiState => ({
  adventureId: null,
  draftAddress: address,
  draftToken: token,
  open: false,
  originYouthIndex: 0,
  returnKey: "",
  returnScreen: "",
  screen: "board",
  selected: "",
  youthId: null,
});

export const mountScouts = (
  host: HTMLElement,
  translate: Translate,
  keys: LauncherConfig["KEY"],
  options: {
    client?: ScoutsClient;
    request?: (options: ScoutsRequestOptions) => Promise<{ body: unknown; status: number } | null>;
    storage?: ScoutsStorage;
    timers?: ScoutsTimers;
  } = {},
) => {
  const client =
    options.client ??
    createScoutsClient({
      request: options.request ?? ((request) => requestJson(() => new XMLHttpRequest(), request)),
      storage: options.storage ?? localStorage,
    });
  const snapshot = client.getSnapshot();
  const ui = createStore(closed(snapshot.apiBaseUrl, snapshot.pinsToken));
  const controls = createScoutsControls({
    client,
    keys,
    timers: options.timers ?? window,
    ui,
  });
  render(<ScoutsView client={client} controls={controls} translate={translate} ui={ui} />, host);
  return {
    bridge: controls,
    client,
    dispose() {
      controls.close();
      client.dispose();
      render(null, host);
    },
  };
};
