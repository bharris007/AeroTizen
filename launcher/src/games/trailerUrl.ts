import { launcherConfig } from "../launcherConfig";

// DadTube is the https helper that can host a YouTube player for the file:// launcher.
export const TRAILER_PAGE_ORIGIN = "https://dadtube.vercel.app";
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const isYoutubeVideoId = (value: string | null | undefined): value is string =>
  typeof value === "string" && YOUTUBE_VIDEO_ID.test(value);

// Ready for an unlisted trailer: DadTube receives the YouTube video id as `v`.
export const trailerPageUrl = (youtubeVideoId: string) => {
  const base = launcherConfig.DADTUBE_URL;
  const join = base.includes("?") ? "&" : "?";
  return base + join + "tv=1&v=" + encodeURIComponent(youtubeVideoId);
};
