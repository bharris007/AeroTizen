import type { AppPresentation } from "../../../contracts/launcher";

// Header pins use the same crisp square artwork as the tile, then a package icon.
export const headerPinSources = (presentation: AppPresentation | undefined): readonly string[] => {
  if (!presentation) {
    return [];
  }
  const artwork = presentation.artwork.filter((source) => source !== "");
  if (!presentation.appIcon || artwork.includes(presentation.appIcon)) {
    return artwork;
  }
  return [...artwork, presentation.appIcon];
};
