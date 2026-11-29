import { useStore } from "../../shared/hooks/useStore";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import { AdventureChecklist } from "../AdventureChecklist/AdventureChecklist";
import type { ScoutsClient } from "../createScoutsClient";
import type { ScoutsControls, ScoutsUiState } from "../createScoutsControls";
import { ElectivesBoard } from "../ElectivesBoard/ElectivesBoard";
import { boardModel, checklistModel, electiveItems, endpointHost, formatSyncTime } from "../progress";
import { SourceEditor } from "../SourceEditor/SourceEditor";
import { YouthColumn } from "../YouthColumn/YouthColumn";

import styles from "./ScoutsView.module.css";

export const ScoutsView = ({
  client,
  controls,
  translate,
  ui,
}: {
  client: ScoutsClient;
  controls: ScoutsControls;
  translate: Translate;
  ui: Store<ScoutsUiState>;
}) => {
  const screen = useStore(ui);
  const data = useStore(client);
  if (!screen.open) {
    return null;
  }
  const language = document.documentElement.lang || "en";
  const columns = boardModel(data.progress, data.pins);
  const checklist =
    screen.screen === "checklist" && screen.youthId && screen.adventureId
      ? checklistModel(data.progress, screen.youthId, screen.adventureId)
      : null;
  const electives =
    screen.screen === "electives" && screen.youthId ? electiveItems(data.progress, data.pins, screen.youthId) : [];
  const electiveName = columns.find((column) => column.youthId === screen.youthId)?.firstName ?? "";
  return (
    <div
      id="scouts"
      class={styles.screen}
      role="dialog"
      aria-label={translate("scouts.title")}
      data-scouts-screen={screen.screen}
    >
      <div class={styles.top}>
        <h1 class={styles.title}>{translate("scouts.title")}</h1>
        <p
          class={styles.sync}
          data-scouts-sync={data.progress.syncStatus}
          data-offline={data.offline ? "true" : "false"}
        >
          {data.progress.syncedAt
            ? translate("scouts.lastSynced", { time: formatSyncTime(data.progress.syncedAt, language) })
            : translate("scouts.notSynced")}
        </p>
        {data.offline && data.progress.syncedAt ? <p class={styles.offline}>{translate("scouts.offline")}</p> : null}
        <p class={styles.hint}>{translate("scouts.exit")}</p>
      </div>
      {screen.screen === "board" && (
        <div class={styles.columns}>
          {columns.map((column) => (
            <YouthColumn
              key={column.youthId}
              column={column}
              selected={screen.selected}
              t={translate}
              onActivate={controls.activate}
            />
          ))}
        </div>
      )}
      {screen.screen === "electives" && (
        <ElectivesBoard
          items={electives}
          name={electiveName}
          selected={screen.selected}
          t={translate}
          onActivate={controls.activate}
        />
      )}
      {screen.screen === "checklist" && checklist && (
        <AdventureChecklist language={language} model={checklist} selected={screen.selected} t={translate} />
      )}
      {screen.screen === "source" && (
        <SourceEditor
          address={screen.draftAddress}
          token={screen.draftToken}
          selected={screen.selected}
          t={translate}
          onAddress={(value) => controls.setDraft(value, screen.draftToken)}
          onToken={(value) => controls.setDraft(screen.draftAddress, value)}
        />
      )}
      {screen.screen === "board" && (
        <div
          class={styles.source}
          role="button"
          data-focused={screen.selected === "source" ? "true" : undefined}
          onClick={() => controls.activate("source")}
        >
          <span>{translate("scouts.source")}</span>
          <span class={styles.sourceHost}>{endpointHost(data.apiBaseUrl)}</span>
        </div>
      )}
    </div>
  );
};
