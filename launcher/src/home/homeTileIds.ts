import type { InstalledApp } from "../contracts/launcher";

interface HomeTileConfig {
  readonly DADTUBE_ID: string;
  readonly FIREPLACE_ID: string;
}

const YOUTUBE_NAME = /^youtube$/i;

// Built-in tiles that are not installed TV apps.
export const isBuiltInTile = (id: string, config: HomeTileConfig) =>
  id === config.FIREPLACE_ID || id === config.DADTUBE_ID;

// DadTube always appears on Watch: right after YouTube when it is pinned, otherwise last.
export const withDadTube = (ids: readonly string[], apps: readonly InstalledApp[], config: HomeTileConfig) => {
  if (ids.includes(config.DADTUBE_ID)) {
    return [...ids];
  }
  const youtube = apps.find((app) => YOUTUBE_NAME.test(app.name));
  const anchor = youtube ? ids.indexOf(youtube.id) : -1;
  if (anchor < 0) {
    return [...ids, config.DADTUBE_ID];
  }
  return [...ids.slice(0, anchor + 1), config.DADTUBE_ID, ...ids.slice(anchor + 1)];
};
