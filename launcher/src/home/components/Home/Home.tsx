import { ArrowUp } from "lucide-preact";
import { useLayoutEffect } from "preact/hooks";

import { SHOW_GAMES_TAB } from "../../../games/showGamesTab";
import {
  orderedHomePanes,
  resolvePinnedHomeIds,
  trackChannelIds,
  watchTileIds,
} from "../../../services/channels/channelRegistry";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import { isBuiltInTile, withDadTube } from "../../homeTileIds";
import type { HomeEnvironment } from "../../types";
import { AppActionsMenu } from "../AppActionsMenu/AppActionsMenu";
import { AppGrid } from "../AppGrid/AppGrid";
import { ContinueWatchingRow } from "../ContinueWatchingRow/ContinueWatchingRow";
import { FamilyBoard } from "../FamilyBoard/FamilyBoard";
import { FamilyExpanded } from "../FamilyExpanded/FamilyExpanded";
import { GamesLibrary } from "../GamesLibrary/GamesLibrary";
import { HomeControl } from "../HomeControl/HomeControl";
import { HomeHeader } from "../HomeHeader/HomeHeader";
import { InputDock } from "../InputDock/InputDock";
import { PinActionsMenu } from "../PinActionsMenu/PinActionsMenu";

import styles from "./Home.module.css";

export const Home = ({ env }: { env: HomeEnvironment }) => {
  const { t } = useTranslation();
  const settings = useStore(env.settings);
  const page = useStoreSelector(env.state, (state) => state.page);
  const active = useStoreSelector(env.state, (state) => state.active);
  const appsEndOffset = useStoreSelector(env.state, (state) => state.appsEndOffset);
  const draft = useStoreSelector(env.state, (state) => state.draft);
  const scroll = useStoreSelector(env.state, (state) => state.scroll);
  const { apps, inputs, items, ready } = useStore(env.inventory);
  const home = withDadTube(
    draft || (settings.homeInitialized ? settings.home : [env.runtime.config.FIREPLACE_ID]),
    apps,
    env.runtime.config,
  );
  const visibleHome = watchTileIds(
    home.filter((id) => isBuiltInTile(id, env.runtime.config) || !ready || apps.some((app) => app.id === id)),
  );
  const pinnedHomeIds = orderedHomePanes(resolvePinnedHomeIds(settings.pinnedHomeIds, settings.pinnedHomeInitialized));
  const trackIds = trackChannelIds();
  const showContinueWatching = page === "home" && settings.continueWatching && items.length > 0;
  const dockInputs =
    page === "home" &&
    inputs.length > 0 &&
    !showContinueWatching &&
    visibleHome.length > 0 &&
    (settings.homeAppLayout === "scroll" || visibleHome.length <= settings.homeCardColumns);
  const atAppsEnd = page === "apps" && scroll === appsEndOffset;
  useLayoutEffect(() => {
    env.bridge.focus();
  }, [
    env,
    page,
    apps,
    inputs,
    items,
    ready,
    settings.home,
    settings.homeInitialized,
    settings.pinnedHeaderIds,
    settings.pinnedHomeIds,
    draft,
    settings.homeCardColumns,
    settings.homeAppLayout,
    settings.clockLayout,
    settings.aeroClockStyle,
  ]);
  return (
    <div class={styles.home} data-home data-expanded={settings.clockLayout === "custom" ? "true" : "false"}>
      <HomeHeader env={env} />
      <div
        class={styles.viewport}
        data-home-viewport
        data-scrolled={scroll > 0 ? "true" : "false"}
        data-at-apps-end={atAppsEnd ? "true" : "false"}
        aria-hidden={!active}
      >
        <div class={styles.mask} data-home-mask data-scrolled={scroll > 0 && !atAppsEnd ? "true" : "false"}>
          <div
            class={styles.maskContent}
            data-home-mask-content
            data-scrolled={scroll > 0 && !atAppsEnd ? "true" : "false"}
          >
            <main
              id="rows"
              class={styles.rows}
              data-home-content
              data-page={page}
              data-docked={dockInputs ? "true" : "false"}
              ref={env.rows}
              style={{ "--home-offset": -scroll + "px", "--apps-end-offset": appsEndOffset + "px" }}
            >
              <div class={styles.page} data-home-page data-page={page} data-docked={dockInputs ? "true" : "false"}>
                <AppGrid
                  env={env}
                  ids={visibleHome}
                  apps={apps}
                  settings={settings}
                  page="home"
                  shown={page === "home"}
                  active={active}
                  label={t("home.homeApps")}
                />
                <AppGrid
                  env={env}
                  ids={apps.map((app) => app.id)}
                  apps={apps}
                  settings={settings}
                  page="apps"
                  shown={page === "apps"}
                  active={active}
                  label={t("home.allApps")}
                />
                <p id="apps-empty" class={styles.empty} hidden={page !== "apps" || apps.length > 0}>
                  {t("home.emptyApps")}
                </p>
                <AppGrid
                  env={env}
                  ids={trackIds}
                  apps={apps}
                  settings={settings}
                  page="track"
                  shown={page === "track"}
                  active={active}
                  label={t("channels.track")}
                />
                <FamilyBoard
                  env={env}
                  pinnedHomeIds={pinnedHomeIds}
                  shown={page === "family"}
                  timeFormat={settings.timeFormat}
                />
                {SHOW_GAMES_TAB && <GamesLibrary env={env} shown={page === "games"} />}
                <ContinueWatchingRow
                  env={env}
                  items={items}
                  showHeading={settings.showContinueWatchingHeading}
                  visible={showContinueWatching}
                />
                <InputDock
                  env={env}
                  inputs={inputs}
                  visible={page === "home"}
                  showHeading={settings.showInputsHeading}
                />
              </div>
              {page === "apps" && apps.length > 0 && (
                <HomeControl
                  env={env}
                  controlKey="back-to-top"
                  className={styles.backToTop}
                  title={t("home.backToTop")}
                  preserveSelection
                >
                  <Icon icon={ArrowUp} />
                </HomeControl>
              )}
            </main>
          </div>
        </div>
      </div>
      {(page === "home" || page === "track") && (
        <p class={styles.keyHint} data-channel-key-hint>
          <kbd>{t("channels.holdOk")}</kbd>
          {t("channels.holdAction")}
        </p>
      )}
      <AppActionsMenu env={env} />
      <PinActionsMenu env={env} />
      <FamilyExpanded env={env} timeFormat={settings.timeFormat} unit={settings.tempUnit === "F" ? "F" : "C"} />
    </div>
  );
};
