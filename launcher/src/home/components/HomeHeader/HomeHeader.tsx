import { Settings } from "lucide-preact";
import { useEffect } from "preact/hooks";

import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import { HeaderStatus } from "../../../status/HeaderStatus/HeaderStatus";
import { HOME_CHRISTMAS_TOUCH } from "../../christmasTouch";
import type { HomeEnvironment } from "../../types";
import { ChristmasTreeIcon } from "../ChristmasTreeIcon/ChristmasTreeIcon";
import { EagleIcon } from "../EagleIcon/EagleIcon";
import { HeaderFocusIndicator } from "../HeaderFocusIndicator/HeaderFocusIndicator";
import { HomeChristmasSnow } from "../HomeChristmasSnow/HomeChristmasSnow";
import { HomeControl } from "../HomeControl/HomeControl";
import { ScoutsTentIcon } from "../ScoutsTentIcon/ScoutsTentIcon";

import styles from "./HomeHeader.module.css";

// The remote crosses the Scouts and Christmas icons on its way to the eagle, so warming starts there.
const EAGLE_NEIGHBOURS = ["eagle-shortcut", "christmas-shortcut", "scouts-shortcut"];

export const HomeHeader = ({ env }: { env: HomeEnvironment }) => {
  const { t } = useTranslation();
  const page = useStoreSelector(env.state, (state) => state.page);
  const active = useStoreSelector(env.state, (state) => state.active);
  const { unread } = useStore(env.updates);
  const settings = useStore(env.settings);
  const eagleNear = useStoreSelector(env.state, (state) => state.active && EAGLE_NEIGHBOURS.includes(state.selected));
  // With the remote on the eagle or the icons beside it, the live stream starts muted behind the scenes
  // so OK shows live video at once.
  useEffect(() => {
    if (!eagleNear) {
      return;
    }
    window.Eagle?.prime?.();
    return () => window.Eagle?.unprime?.();
  }, [eagleNear]);
  const settingsTitle = t(unread ? "settings.about.homeNotice" : "common.settings");
  return (
    <header
      class={styles.header}
      data-home-header
      data-expanded={settings.clockLayout === "custom" ? "true" : "false"}
      aria-hidden={!active}
    >
      {HOME_CHRISTMAS_TOUCH && <HomeChristmasSnow />}
      <div class={styles.shortcuts} data-header-shortcuts>
        <HeaderFocusIndicator env={env} theme={settings.theme} />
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
        <HomeControl
          env={env}
          id="eagle-shortcut"
          controlKey="eagle-shortcut"
          className={styles.shortcut + " " + styles.eagle}
          preserveSelection
          title={t("eagle.title")}
        >
          <EagleIcon />
        </HomeControl>
        <HomeControl
          env={env}
          id="christmas-shortcut"
          controlKey="christmas-shortcut"
          className={styles.shortcut + " " + styles.christmas}
          preserveSelection
          title={t("christmas.mode")}
        >
          <ChristmasTreeIcon />
        </HomeControl>
        <HomeControl
          env={env}
          id="scouts-shortcut"
          controlKey="scouts-shortcut"
          className={styles.shortcut}
          preserveSelection
          title={t("scouts.title")}
        >
          <ScoutsTentIcon />
        </HomeControl>
      </div>
      <nav class={styles.tabs} data-header-tabs aria-label={t("home.views")}>
        <HeaderFocusIndicator env={env} group="tabs" theme={settings.theme} />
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
      </nav>
      <HeaderStatus settings={env.settings} status={env.status} clock={env.runtime.clock} />
    </header>
  );
};
