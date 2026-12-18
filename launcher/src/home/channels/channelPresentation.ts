import type { InternalChannelId } from "../../services/channels/channelRegistry";
import type { MessageKey } from "../../shared/i18n/catalogues";

export const CHANNEL_TITLE_KEYS: Record<InternalChannelId, MessageKey> = {
  calendar: "family.calendar",
  christmas: "channels.christmas",
  eagles: "eagle.title",
  scouts: "scouts.title",
  weather: "family.weather",
};
