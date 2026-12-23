// Full-screen trailer player URL. The video id is the only variable part.
export const TRAILER_PAGE_ORIGIN = "https://www.youtube.com";
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export const isYoutubeVideoId = (value: string | null | undefined): value is string =>
  typeof value === "string" && YOUTUBE_VIDEO_ID.test(value);

export const trailerPageUrl = (youtubeVideoId: string) =>
  TRAILER_PAGE_ORIGIN + "/embed/" + encodeURIComponent(youtubeVideoId) + "?autoplay=1&rel=0&playsinline=1";
