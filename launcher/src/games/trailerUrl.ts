// The launcher page is file://, which sends no referrer, and YouTube then refuses the embed (error 153).
// This DadTube https helper holds the player so YouTube sees a real origin, the same way Eagle Cam does.
export const TRAILER_PAGE_ORIGIN = "https://dadtube.vercel.app";
// The TV caches this address. Bump the query when the host page changes so the
// next launcher build loads the new player instead of a stored copy.
export const TRAILER_PAGE_VERSION = "1";
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const isYoutubeVideoId = (value: string | null | undefined): value is string =>
  typeof value === "string" && YOUTUBE_VIDEO_ID.test(value);

export const trailerPageUrl = (youtubeVideoId: string) =>
  TRAILER_PAGE_ORIGIN + "/trailer?v=" + TRAILER_PAGE_VERSION + "&id=" + encodeURIComponent(youtubeVideoId);
