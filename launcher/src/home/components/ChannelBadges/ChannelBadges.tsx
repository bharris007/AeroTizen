import { House, Pin } from "lucide-preact";

import { Icon } from "../../../shared/icons/Icon/Icon";

import styles from "./ChannelBadges.module.css";

export const ChannelBadges = ({ headerPinned, homePinned }: { headerPinned: boolean; homePinned: boolean }) => {
  if (!headerPinned && !homePinned) {
    return null;
  }
  return (
    <span class={styles.badges}>
      {headerPinned ? (
        <span class={styles.badge} data-pin-badge>
          <Icon icon={Pin} />
        </span>
      ) : null}
      {homePinned ? (
        <span class={styles.badge} data-home-badge>
          <Icon icon={House} />
        </span>
      ) : null}
    </span>
  );
};
