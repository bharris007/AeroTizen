import { channelKey } from "../../../services/channels/channelRegistry";
import { AppCard } from "../../../shared/components/AppCard/AppCard";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { channelArtwork } from "../../channels/channelArtwork";
import { CHANNEL_TITLE_KEYS } from "../../channels/channelPresentation";
import type { HomeEnvironment } from "../../types";
import { ChannelBadges } from "../ChannelBadges/ChannelBadges";
import { HomeControl } from "../HomeControl/HomeControl";

import styles from "./ChannelCard.module.css";

export const ChannelCard = ({
  env,
  headerPinned,
  homePinned,
  id,
  registered,
}: {
  env: HomeEnvironment;
  headerPinned: boolean;
  homePinned: boolean;
  id: string;
  registered: boolean;
}) => {
  const { t } = useTranslation();
  const titleKey = CHANNEL_TITLE_KEYS[id as keyof typeof CHANNEL_TITLE_KEYS];
  const title = titleKey ? t(titleKey) : id;
  const artwork = channelArtwork(id);
  return (
    <AppCard
      variant="home"
      active={registered}
      renderControl={({ className, children }) => (
        <HomeControl
          env={env}
          controlKey={channelKey(id)}
          dataId={id}
          registered={registered}
          className={className + " " + styles.tile}
          title={title}
          dataAttributes={{ "data-channel": id }}
        >
          {children}
        </HomeControl>
      )}
    >
      {artwork ? <img class={styles.art} src={artwork.tile} alt="" data-channel-art={id} /> : null}
      <span class={styles.scrim} />
      <span class={styles.name}>{title}</span>
      <ChannelBadges headerPinned={headerPinned} homePinned={homePinned} />
    </AppCard>
  );
};
