import { useEffect } from "preact/hooks";

import type { ScoutsClient } from "../../scouts/createScoutsClient";
import type { ScoutsUiState } from "../../scouts/createScoutsControls";
import { ScoutsView } from "../../scouts/ScoutsView/ScoutsView";
import type { Translate } from "../../shared/i18n/createTranslations";
import { createStore } from "../../shared/state/createStore";

// The pack board, always open and with nothing focused: it is looked at, never driven.
const BOARD = createStore<ScoutsUiState>({
  adventureId: null,
  draftAddress: "",
  draftToken: "",
  open: true,
  originYouthIndex: 0,
  returnKey: "",
  screen: "board",
  selected: "",
  youthId: null,
});
const NO_CONTROLS = { activate() {}, setDraft() {} };

export const ScoutsPanel = ({ client, translate }: { client: ScoutsClient; translate: Translate }) => {
  // The board is kept fresh by Scouts itself only while it is open, so catch up once as it comes round.
  useEffect(() => {
    void client.refresh();
  }, [client]);
  return <ScoutsView client={client} controls={NO_CONTROLS} passive translate={translate} ui={BOARD} />;
};
