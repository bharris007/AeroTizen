export type WaypointLabelSide = "left" | "right";

export interface WaypointLabelBox {
  readonly height: number;
  readonly width: number;
}

export interface WaypointMarkerBox {
  readonly centerX: number;
  readonly centerY: number;
  readonly radius: number;
}

export interface WaypointLabelPlacement {
  readonly left: number;
  readonly side: WaypointLabelSide;
  readonly top: number;
}

export const WAYPOINT_LABEL_EDGE_PAD_PX = 12;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Keep each label on the same vertical centre as its circle, then park it on the side
// that stays inside the scene. Right is the default so the climb reads left-to-label.
export const placeWaypointLabel = ({
  edgePadPx = WAYPOINT_LABEL_EDGE_PAD_PX,
  gapPx,
  label,
  marker,
  sceneHeight,
  sceneWidth,
}: {
  edgePadPx?: number;
  gapPx: number;
  label: WaypointLabelBox;
  marker: WaypointMarkerBox;
  sceneHeight: number;
  sceneWidth: number;
}): WaypointLabelPlacement => {
  const rightLeft = marker.centerX + marker.radius + gapPx;
  const leftLeft = marker.centerX - marker.radius - gapPx - label.width;
  const fitsRight = rightLeft + label.width <= sceneWidth - edgePadPx;
  const fitsLeft = leftLeft >= edgePadPx;
  const side: WaypointLabelSide = fitsRight || !fitsLeft ? "right" : "left";
  const unclampedLeft = side === "right" ? rightLeft : leftLeft;
  const maxLeft = Math.max(edgePadPx, sceneWidth - edgePadPx - label.width);
  const top = clamp(marker.centerY, label.height / 2 + edgePadPx, sceneHeight - label.height / 2 - edgePadPx);
  return {
    left: clamp(unclampedLeft, edgePadPx, maxLeft),
    side,
    top,
  };
};
