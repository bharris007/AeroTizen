import { FlameIcon } from "../../../shared/icons/FlameIcon";
import { channelArtwork } from "../../channels/channelArtwork";

import styles from "./HomeHeader.module.css";
import { StreamingPinMark } from "./StreamingPinMark";

export const HeaderPinMark = ({
  dadTubeId,
  fireplaceId,
  id,
  letter,
  sources,
}: {
  dadTubeId: string;
  fireplaceId: string;
  id: string;
  letter: string;
  sources: readonly string[];
}) => {
  const artwork = channelArtwork(id);
  if (artwork) {
    return <img class={styles.pinFavicon} src={artwork.favicon} alt="" data-pin-favicon={id} />;
  }
  if (id === dadTubeId) {
    return (
      <span class={styles.pinPlate + " " + styles.dadTube} data-pin-favicon="dadtube">
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <rect x="3" y="7" width="26" height="18" rx="5" fill="#ff1f3d" />
          <path d="M12.5 11.2v9.6l9-4.8z" fill="#fff" />
        </svg>
      </span>
    );
  }
  if (id === fireplaceId) {
    return (
      <span class={styles.pinPlate + " " + styles.fireplace} data-pin-favicon="fireplace">
        <FlameIcon class={styles.fireplaceFlame} />
      </span>
    );
  }
  return <StreamingPinMark letter={letter} sources={sources} />;
};
