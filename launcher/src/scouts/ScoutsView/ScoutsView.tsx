import { useLayoutEffect, useRef } from "preact/hooks";

import { useStore } from "../../shared/hooks/useStore";
import type { MessageKey } from "../../shared/i18n/catalogues";
import type { Translate } from "../../shared/i18n/createTranslations";
import type { Store } from "../../shared/state/createStore";
import { AdventureChecklist } from "../AdventureChecklist/AdventureChecklist";
import type { ScoutsClient } from "../createScoutsClient";
import type { ScoutsControls, ScoutsUiState } from "../createScoutsControls";
import { ElectivesBoard } from "../ElectivesBoard/ElectivesBoard";
import { parseTrailKey, parseTrailPaneKey, SCOUTS_MODE_KEY } from "../navigation";
import { NightSky } from "../NightSky/NightSky";
import { boardModel, checklistModel, electiveItems, formatSynced } from "../progress";
import { revealFocused } from "../revealFocused";
import { SourceEditor } from "../SourceEditor/SourceEditor";
import { trailModel } from "../trail";
import { TrailBoard } from "../TrailBoard/TrailBoard";
import { TrailScene } from "../TrailScene/TrailScene";
import { YouthColumn } from "../YouthColumn/YouthColumn";

import styles from "./ScoutsView.module.css";

const clockLabel = (language: string) =>
  new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" }).format(new Date());

const onTrailScreen = (screen: ScoutsUiState["screen"]) => screen === "trail" || screen === "trail-detail";

const adventureSelected = (screen: ScoutsUiState["screen"], selected: string) =>
  screen === "trail-detail" || (screen === "trail" && parseTrailKey(selected) !== null);

const backHint = (screen: ScoutsUiState["screen"], selected: string): MessageKey => {
  if (screen === "trail-detail") {
    return "scouts.hintBackTrails";
  }
  if (screen === "trail" && parseTrailKey(selected)) {
    return "scouts.hintBackPane";
  }
  return "scouts.hintExit";
};

export const ScoutsView = ({
  client,
  controls,
  passive = false,
  translate,
  ui,
}: {
  client: ScoutsClient;
  controls: Pick<ScoutsControls, "activate" | "setDraft">;
  // Shown with nobody at the remote (the screensaver): no remote-key hints or Pack source button.
  passive?: boolean;
  translate: Translate;
  ui: Store<ScoutsUiState>;
}) => {
  const board = useRef<HTMLDivElement>(null);
  const screen = useStore(ui);
  const data = useStore(client);
  useLayoutEffect(() => {
    if (!screen.open || screen.screen !== "board") {
      return;
    }
    const node = board.current?.querySelector('[data-focused="true"]');
    if (board.current && node instanceof HTMLElement) {
      const next = revealFocused(
        board.current.getBoundingClientRect(),
        node.getBoundingClientRect(),
        board.current.scrollTop,
        board.current.scrollLeft,
      );
      board.current.scrollTop = next.top;
      board.current.scrollLeft = next.left;
    }
  }, [screen.open, screen.screen, screen.selected]);
  if (!screen.open) {
    return null;
  }
  const language = document.documentElement.lang || "en";
  const columns = boardModel(data.progress, data.pins);
  const active = columns.find((column) => column.youthId === screen.youthId);
  const checklist =
    screen.screen === "checklist" && screen.youthId && screen.adventureId
      ? checklistModel(data.progress, data.pins, screen.youthId, screen.adventureId)
      : null;
  const electives =
    screen.screen === "electives" && screen.youthId ? electiveItems(data.progress, data.pins, screen.youthId) : [];
  const synced = formatSynced(data.progress.syncedAt, language, Date.now());
  const subtitle = checklist === null ? translate("scouts.pack") : checklist.firstName + " · " + checklist.rankName;
  const browsing = screen.screen === "board" || onTrailScreen(screen.screen);
  const trails = onTrailScreen(screen.screen) ? trailModel(data.progress, data.pins) : [];
  const detailYouth = parseTrailKey(screen.selected)?.youthId ?? screen.youthId;
  const detailTrail = trails.find((trail) => trail.youthId === detailYouth) ?? null;
  const showPin = screen.screen === "board" || adventureSelected(screen.screen, screen.selected);
  return (
    <div
      id="scouts"
      class={styles.screen}
      role="dialog"
      aria-label={translate("scouts.title")}
      data-scouts-screen={screen.screen}
    >
      <NightSky />
      <div class={styles.top}>
        <h1 class={styles.title}>{translate("scouts.title")}</h1>
        <p class={styles.sub}>{subtitle}</p>
        <div class={styles.icons}>
          {browsing && !passive ? (
            <button
              type="button"
              class={styles.mode}
              data-scouts-mode={onTrailScreen(screen.screen) ? "trail" : "cards"}
              data-focused={screen.selected === SCOUTS_MODE_KEY ? "true" : undefined}
              aria-label={translate("scouts.modeToggle")}
              onClick={() => controls.activate(SCOUTS_MODE_KEY)}
            >
              <span class={styles.modeOption} data-active={screen.screen === "board" ? "true" : "false"}>
                {translate("scouts.modeCards")}
              </span>
              <span class={styles.modeOption} data-active={onTrailScreen(screen.screen) ? "true" : "false"}>
                {translate("scouts.modeTrail")}
              </span>
            </button>
          ) : null}
          <span class={styles.clock}>{clockLabel(language)}</span>
        </div>
      </div>
      {screen.screen === "trail" && (
        <TrailBoard
          focusedKey={parseTrailKey(screen.selected) ? screen.selected : null}
          focusedYouthId={parseTrailPaneKey(screen.selected)}
          onActivate={controls.activate}
          t={translate}
          trails={trails}
        />
      )}
      {screen.screen === "trail-detail" && detailTrail && (
        <div class={styles.detail}>
          <TrailScene
            focusedKey={screen.selected}
            onActivate={controls.activate}
            t={translate}
            trail={detailTrail}
            variant="panorama"
          />
        </div>
      )}
      {screen.screen === "board" && (
        <div class={styles.columns} ref={board}>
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
          name={active?.firstName ?? ""}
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
      <div class={styles.foot}>
        <div
          class={styles.sync}
          role={browsing && !passive ? "button" : undefined}
          data-scouts-sync={data.progress.syncStatus}
          data-offline={data.offline ? "true" : "false"}
          data-focused={browsing && screen.selected === "source" ? "true" : undefined}
          onClick={browsing && !passive ? () => controls.activate("source") : undefined}
        >
          <span class={styles.dot} aria-hidden="true" />
          <span>
            {synced.time ? translate(synced.key, { time: synced.time }) : translate(synced.key)}
            {data.offline && data.progress.syncedAt ? " · " + translate("scouts.offline") : ""}
            {screen.screen === "checklist" ? " · " + translate("scouts.viewOnly") : ""}
          </span>
        </div>
        {passive ? null : (
          <div class={styles.keys}>
            {screen.screen === "checklist" ? (
              <span>
                <kbd>{translate("scouts.keyBack")}</kbd>
                {translate("scouts.hintBackTo")}
                {checklist?.pinned ? (
                  <span>
                    <kbd>{translate("scouts.keyHold")}</kbd>
                    {translate("scouts.hintUnpin")}
                  </span>
                ) : null}
              </span>
            ) : (
              <span>
                <kbd>{translate("scouts.keyOk")}</kbd>
                {translate("scouts.hintOpen")}
                {showPin ? (
                  <span>
                    <kbd>{translate("scouts.keyHold")}</kbd>
                    {translate("scouts.hintPin")}
                  </span>
                ) : null}
                <kbd>{translate("scouts.keyBack")}</kbd>
                {translate(backHint(screen.screen, screen.selected))}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
