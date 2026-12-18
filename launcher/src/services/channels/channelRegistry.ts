// Internal channels share one registry. Watch and Track are buckets of that list;
// installed TV apps join the watch bucket at the grid, not in this table.
export type ChannelBucket = "watch" | "track";

export interface ChannelDefinition {
  readonly bucket: ChannelBucket;
  readonly homeEligible: boolean;
  readonly id: string;
}

export const HEADER_PIN_LIMIT = 5;

// First launch shows both Home panes. An explicit empty list is a later choice.
export const DEFAULT_PINNED_HOME_IDS = ["calendar", "weather"] as const;

// Weather stays left of Calendar so the default Home matches the previous board.
export const HOME_PANE_ORDER = ["weather", "calendar"] as const;

export const INTERNAL_CHANNELS = [
  { id: "eagles", bucket: "watch", homeEligible: false },
  { id: "scouts", bucket: "track", homeEligible: false },
  { id: "christmas", bucket: "track", homeEligible: false },
  { id: "weather", bucket: "track", homeEligible: true },
  { id: "calendar", bucket: "track", homeEligible: true },
] as const satisfies readonly ChannelDefinition[];

export type InternalChannelId = (typeof INTERNAL_CHANNELS)[number]["id"];

const HOME_ELIGIBLE_IDS: readonly string[] = INTERNAL_CHANNELS.filter((channel) => channel.homeEligible).map(
  (channel) => channel.id,
);

export const channelById = (id: string) => INTERNAL_CHANNELS.find((channel) => channel.id === id);

export const isHomeEligible = (id: string) => HOME_ELIGIBLE_IDS.includes(id);

export const channelsInBucket = (bucket: ChannelBucket) =>
  INTERNAL_CHANNELS.filter((channel) => channel.bucket === bucket);

export const trackChannelIds = () => channelsInBucket("track").map((channel) => channel.id);

export const watchChannelIds = () => channelsInBucket("watch").map((channel) => channel.id);

// Streaming tiles keep their saved order. Internal watch channels follow them.
export const watchTileIds = (appIds: readonly string[]) => [
  ...appIds,
  ...watchChannelIds().filter((id) => !appIds.includes(id)),
];

export const orderedHomePanes = (ids: readonly string[]) => HOME_PANE_ORDER.filter((id) => ids.includes(id));

export const channelKey = (id: string) => "channel:" + id;

export const pinKey = (id: string) => "pin:" + id;

export const idFromKey = (key: string, prefix: "channel:" | "pin:" | "app:") =>
  key.startsWith(prefix) ? key.slice(prefix.length) : null;

export type HeaderPinStatus = "limit" | "pinned" | "unpinned";

export interface HeaderPinUpdate {
  readonly ids: readonly string[];
  readonly status: HeaderPinStatus;
}

export const toggleHeaderPin = (ids: readonly string[], id: string): HeaderPinUpdate => {
  if (ids.includes(id)) {
    return { status: "unpinned", ids: ids.filter((item) => item !== id) };
  }
  if (ids.length >= HEADER_PIN_LIMIT) {
    return { status: "limit", ids };
  }
  return { status: "pinned", ids: [...ids, id] };
};

export type HomePinStatus = "ignored" | "pinned" | "unpinned";

export interface HomePinUpdate {
  readonly ids: readonly string[];
  readonly status: HomePinStatus;
}

export const toggleHomePin = (ids: readonly string[], id: string): HomePinUpdate => {
  if (!isHomeEligible(id)) {
    return { status: "ignored", ids };
  }
  if (ids.includes(id)) {
    return { status: "unpinned", ids: ids.filter((item) => item !== id) };
  }
  return { status: "pinned", ids: [...ids, id] };
};

// Missing or invalid storage uses the first-launch default. An array, even empty, is a choice.
export const normalizePinnedHomeIds = (value: unknown): string[] | null => {
  if (!Array.isArray(value)) {
    return null;
  }
  return [...new Set(value.filter((id): id is string => typeof id === "string" && isHomeEligible(id)))].slice(0, 2);
};

export const resolvePinnedHomeIds = (ids: readonly string[] | null | undefined, initialized?: boolean) => {
  if (initialized === false || ids === null || ids === undefined) {
    return [...DEFAULT_PINNED_HOME_IDS];
  }
  return ids.filter((id) => isHomeEligible(id));
};
