import type { InternalChannelId } from "../../services/channels/channelRegistry";

export interface ChannelArtwork {
  readonly favicon: string;
  readonly tile: string;
}

// Full-bleed tile art and the matching header favicon. Paths are relative to the
// launcher root so the widget copy ships them in dist/launcher/assets.
const CHANNEL_ARTWORK: Record<InternalChannelId, ChannelArtwork> = {
  calendar: { favicon: "assets/channels/calendar-favicon.png", tile: "assets/channels/calendar.png" },
  christmas: { favicon: "assets/channels/christmas-favicon.png", tile: "assets/channels/christmas.png" },
  eagles: { favicon: "assets/channels/eagle-cam-favicon.png", tile: "assets/channels/eagle-cam.png" },
  scouts: { favicon: "assets/channels/scouts-favicon.png", tile: "assets/channels/scouts.png" },
  weather: { favicon: "assets/channels/weather-favicon.png", tile: "assets/channels/weather.png" },
};

const isChannelId = (id: string): id is InternalChannelId =>
  id === "calendar" || id === "christmas" || id === "eagles" || id === "scouts" || id === "weather";

export const channelArtwork = (id: string): ChannelArtwork | undefined =>
  isChannelId(id) ? CHANNEL_ARTWORK[id] : undefined;
