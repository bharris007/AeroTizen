import { Settings } from "lucide-preact";
import { useEffect } from "preact/hooks";

import { HOME_TAB_KEYS, SHOW_GAMES_TAB } from "../../../games/showGamesTab";
import { pinKey } from "../../../services/channels/channelRegistry";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import { HeaderStatus } from "../../../status/HeaderStatus/HeaderStatus";
import { CHANNEL_TITLE_KEYS } from "../../channels/channelPresentation";
import { HOME_CHRISTMAS_TOUCH } from "../../christmasTouch";
import type { HomeEnvironment } from "../../types";
import { HeaderFocusIndicator } from "../HeaderFocusIndicator/HeaderFocusIndicator";
import { HomeChristmasSnow } from "../HomeChristmasSnow/HomeChristmasSnow";
import { HomeControl } from "../HomeControl/HomeControl";

import { HeaderPinMark } from "./HeaderPinMark";
import { headerPinSources } from "./headerPinSources";
import styles from "./HomeHeader.module.css";

export const HomeHeader = ({ env }: { env: HomeEnvironment }) => {
  const { t } = useTranslation();
  const page = useStoreSelector(env.state, (state) => state.page);
  const active = useStoreSelector(env.state, (state) => state.active);
  const { unread } = useStore(env.updates);
  const settings = useStore(env.settings);
  const { apps } = useStore(env.inventory);
  const pins = settings.pinnedHeaderIds;
  const eagleNear = useStoreSelector(
    env.state,
    (state) => state.active && (state.selected === "channel:eagles" || state.selected === "pin:eagles"),
  );
  // With the remote on the eagle tile or its header pin, the live stream starts muted
  // so OK shows live video at once.
  useEffect(() => {
    if (!eagleNear) {
      return;
    }
    window.Eagle?.prime?.();
    return () => window.Eagle?.unprime?.();
  }, [eagleNear]);
  const settingsTitle = t(unread ? "settings.about.homeNotice" : "common.settings");
  const pinTitle = (id: string, appName: string | undefined) => {
    const titleKey = CHANNEL_TITLE_KEYS[id as keyof typeof CHANNEL_TITLE_KEYS];
    if (titleKey) {
      return t(titleKey);
    }
    return appName || id;
  };
  return (
    <header
      class={styles.header}
      data-home-header
      data-expanded={settings.clockLayout === "custom" ? "true" : "false"}
      data-header-pins={pins.length}
      aria-hidden={!active}
    >
      {HOME_CHRISTMAS_TOUCH && <HomeChristmasSnow />}
      <div class={styles.shortcuts} data-header-shortcuts>
        {/* The gear keeps the round plate. Pins draw their own rounded-square ring. */}
        <HeaderFocusIndicator env={env} keys={["gear"]} theme={settings.theme} />
        <HomeControl
          env={env}
          id="gear"
          controlKey="gear"
          className={styles.shortcut}
          preserveSelection
          title={settingsTitle}
        >
          <Icon icon={Settings} />
          {unread && <span class={styles.notice} data-home-update-notice aria-hidden="true" />}
        </HomeControl>
        {pins.map((id) => {
          const app = apps.find((item) => item.id === id);
          const letter = (app?.name || id).slice(0, 1);
          return (
            <HomeControl
              key={id}
              env={env}
              id={"header-pin-" + id}
              controlKey={pinKey(id)}
              className={styles.shortcut + " " + styles.pin}
              preserveSelection
              title={pinTitle(id, app?.name)}
              dataAttributes={{ "data-header-pin": id }}
            >
              <HeaderPinMark
                id={id}
                letter={letter}
                sources={headerPinSources(app ? env.describe(app) : undefined)}
                dadTubeId={env.runtime.config.DADTUBE_ID}
                fireplaceId={env.runtime.config.FIREPLACE_ID}
              />
            </HomeControl>
          );
        })}
      </div>
      <nav class={styles.tabs} data-header-tabs aria-label={t("home.views")}>
        <HeaderFocusIndicator env={env} group="tabs" keys={HOME_TAB_KEYS} theme={settings.theme} />
        <HomeControl
          env={env}
          id="family-tab"
          controlKey="family-tab"
          className={styles.tab}
          title={t("home.family")}
          pressed={page === "family"}
        >
          {t("home.family")}
        </HomeControl>
        <HomeControl
          env={env}
          id="home-tab"
          controlKey="home-tab"
          className={styles.tab}
          title={t("home.home")}
          pressed={page === "home"}
        >
          {t("home.home")}
        </HomeControl>
        <HomeControl
          env={env}
          id="track-tab"
          controlKey="track-tab"
          className={styles.tab}
          title={t("channels.track")}
          pressed={page === "track"}
        >
          {t("channels.track")}
        </HomeControl>
        {SHOW_GAMES_TAB && (
          <HomeControl
            env={env}
            id="games-tab"
            controlKey="games-tab"
            className={styles.tab}
            title={t("home.games")}
            pressed={page === "games"}
          >
            {t("home.games")}
          </HomeControl>
        )}
      </nav>
      <HeaderStatus settings={env.settings} status={env.status} clock={env.runtime.clock} />
    </header>
  );
};
