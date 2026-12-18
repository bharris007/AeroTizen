import type { InstalledApp } from "../../../contracts/launcher";
import type { SettingsSnapshot } from "../../../contracts/preferences";
import { channelById, resolvePinnedHomeIds } from "../../../services/channels/channelRegistry";
import { getAppGridColumns } from "../../../shared/apps/appCardSizes";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import type { HomeEnvironment } from "../../types";
import { AppCard } from "../AppCard";
import { AppStoreCard } from "../AppStoreCard/AppStoreCard";
import { ChannelCard } from "../ChannelCard/ChannelCard";
import { DadTubeCard } from "../DadTubeCard/DadTubeCard";
import { FireplaceCard } from "../FireplaceCard/FireplaceCard";
import { HorizontalScroller } from "../HorizontalScroller/HorizontalScroller";

import styles from "./AppGrid.module.css";

export const AppGrid = ({
  env,
  ids,
  apps,
  settings,
  page,
  shown,
  active,
  label,
}: {
  env: HomeEnvironment;
  ids: readonly string[];
  apps: readonly InstalledApp[];
  settings: SettingsSnapshot;
  page: "apps" | "home" | "track";
  shown: boolean;
  active: boolean;
  label: string;
}) => {
  const appOffset = useStoreSelector(env.state, (state) => state.appOffset);
  const gridPage = page === "apps" ? "apps" : "home";
  const scroll = gridPage === "home" && settings.homeAppLayout === "scroll";
  const homePins = resolvePinnedHomeIds(settings.pinnedHomeIds, settings.pinnedHomeInitialized);
  const headerPins = settings.pinnedHeaderIds;
  return (
    <HorizontalScroller
      id={shown ? "grid" : page + "-grid-parked"}
      label={label}
      enabled={scroll}
      visible={shown}
      trackClass={styles.grid}
      trackData={{
        "data-app-grid": "",
        "data-columns": getAppGridColumns(settings.homeCardColumns, gridPage),
        "data-page": page,
        "data-expanded": settings.clockLayout === "custom" ? "true" : "false",
        "data-scroll": scroll ? "true" : "false",
      }}
      trackRef={gridPage === "home" ? env.appItems : undefined}
      viewportRef={gridPage === "home" ? env.appViewport : undefined}
      offset={appOffset}
      onOffsetChange={(offset) => env.state.set({ ...env.state.getSnapshot(), appOffset: offset })}
    >
      {page === "apps" && <AppStoreCard env={env} registered={shown} />}
      {ids.map((id) => {
        if (channelById(id)) {
          return (
            <ChannelCard
              key={id}
              env={env}
              id={id}
              registered={shown}
              headerPinned={headerPins.includes(id)}
              homePinned={homePins.includes(id)}
            />
          );
        }
        if (id === env.runtime.config.FIREPLACE_ID) {
          return (
            <FireplaceCard
              key={id}
              env={env}
              registered={shown}
              headerPinned={page === "home" && headerPins.includes(id)}
            />
          );
        }
        if (id === env.runtime.config.DADTUBE_ID) {
          return (
            <DadTubeCard
              key={id}
              env={env}
              registered={shown}
              headerPinned={page === "home" && headerPins.includes(id)}
            />
          );
        }
        const app = apps.find((app) => app.id === id) || { id, name: id, icon: "" };
        return (
          <AppCard
            key={id}
            env={env}
            app={app}
            active={active && shown}
            headerPinned={page === "home" && headerPins.includes(id)}
            onHome={page === "apps" ? settings.home.includes(id) : undefined}
          />
        );
      })}
    </HorizontalScroller>
  );
};
