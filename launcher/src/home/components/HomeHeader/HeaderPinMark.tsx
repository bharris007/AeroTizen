import { channelById } from "../../../services/channels/channelRegistry";
import { ChannelGlyph } from "../ChannelGlyph/ChannelGlyph";

import styles from "./HomeHeader.module.css";

export const HeaderPinMark = ({ icon, id, letter }: { icon?: string; id: string; letter: string }) => {
  if (channelById(id)) {
    return <ChannelGlyph id={id} />;
  }
  if (icon) {
    return <img class={styles.pinArt} src={icon} alt="" />;
  }
  return <span class={styles.pinLetter}>{letter}</span>;
};
