// Tizen's older Chromium can leak unmounted FamilyRadarMap nodes. A second Back on
// Home was leaving a hidden extra card ~2900px down that kept loading images.
// Keep at most one live [data-family-radar-map] in the document. A full-screen
// map always wins over a leftover or still-mounted card.
export const enforceSingleRadarMap = (keep?: Element | null) => {
  if (typeof document === "undefined") {
    return;
  }
  const maps = Array.from(document.querySelectorAll("[data-family-radar-map]"));
  if (maps.length <= 1) {
    return;
  }
  const fulls = maps.filter((node) => node.getAttribute("data-radar-chrome") === "full");
  const inList = (node: Element | null | undefined, list: Element[]) => Boolean(node && list.includes(node));
  const preferred = (() => {
    if (fulls.length > 0) {
      return inList(keep, fulls) ? keep! : fulls[fulls.length - 1];
    }
    if (inList(keep, maps)) {
      return keep!;
    }
    return maps[0];
  })();
  maps.forEach((node) => {
    if (node !== preferred) {
      node.remove();
    }
  });
};
