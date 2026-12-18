import type { TrailBand } from "./trail";

export interface TrailPoint {
  readonly x: number;
  readonly y: number;
}

// Foot of the painted dirt path first. The last point stops just below the golden peak.
// Both curves climb (y shrinks) so the waypoint labels stack without crossing.
export const PANE_SUMMIT: TrailPoint = { x: 61.5, y: 15.5 };
export const PANORAMA_SUMMIT: TrailPoint = { x: 67.5, y: 20.5 };

export const PANE_CURVE: readonly TrailPoint[] = [
  { x: 32, y: 94 },
  { x: 36, y: 88 },
  { x: 46, y: 84 },
  { x: 53, y: 78 },
  { x: 55, y: 66 },
  { x: 57, y: 52 },
  { x: 59, y: 38 },
  { x: 60.5, y: 26 },
];

export const PANORAMA_CURVE: readonly TrailPoint[] = [
  { x: 24, y: 94 },
  { x: 28, y: 87 },
  { x: 33, y: 81 },
  { x: 39, y: 75 },
  { x: 48, y: 69 },
  { x: 56, y: 62 },
  { x: 61, y: 54 },
  { x: 64, y: 40 },
  { x: 66.5, y: 30 },
  { x: 67.2, y: 25 },
];

// Waypoints stay off the exact foot and the summit crest, which holds the rank emblem.
const WAYPOINT_START = 0.08;
const WAYPOINT_END = 0.8;
const WAYPOINT_SPREAD_LIMIT = 0.92;
const WAYPOINT_SPREAD_STEP = 0.004;
// Scene-percent gap that keeps 22–26px trail labels from colliding on a 1920×1080 TV.
export const MIN_WAYPOINT_Y_GAP = 5.6;
const SAMPLE_COUNT = 48;

export interface TrailStroke {
  readonly complete: readonly TrailPoint[];
  readonly progress: readonly TrailPoint[];
  readonly upcoming: readonly TrailPoint[];
}

const spanBetween = (start: TrailPoint, end: TrailPoint) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const curveLength = (curve: readonly TrailPoint[]) => {
  let length = 0;
  for (let index = 1; index < curve.length; index += 1) {
    length += spanBetween(curve[index - 1], curve[index]);
  }
  return length;
};

export const pointOnCurve = (curve: readonly TrailPoint[], distance: number): TrailPoint => {
  if (curve.length === 0) {
    return { x: 0, y: 0 };
  }
  if (curve.length === 1 || distance <= 0) {
    return curve[0];
  }
  let remaining = distance;
  for (let index = 1; index < curve.length; index += 1) {
    const start = curve[index - 1];
    const end = curve[index];
    const span = spanBetween(start, end);
    if (remaining <= span || index === curve.length - 1) {
      const ratio = span === 0 ? 0 : Math.min(1, remaining / span);
      return { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio };
    }
    remaining -= span;
  }
  return curve[curve.length - 1];
};

export const waypointDistances = (total: number, count: number): readonly number[] => {
  if (count <= 0 || total <= 0) {
    return [];
  }
  const distances: number[] = [];
  for (let index = 0; index < count; index += 1) {
    const along = count === 1 ? 0.5 : index / (count - 1);
    distances.push(total * (WAYPOINT_START + (WAYPOINT_END - WAYPOINT_START) * along));
  }
  return distances;
};

// Curve-length spacing bunches waypoints where the painted path runs sideways. Push later
// markers uphill until neighbouring labels have room, without leaving the trail.
export const spreadWaypointDistances = (curve: readonly TrailPoint[], count: number): readonly number[] => {
  const total = curveLength(curve);
  const distances = [...waypointDistances(total, count)];
  if (distances.length < 2 || total <= 0) {
    return distances;
  }
  const limit = total * WAYPOINT_SPREAD_LIMIT;
  const step = Math.max(total * WAYPOINT_SPREAD_STEP, 0.05);
  for (let index = 1; index < distances.length; index += 1) {
    const previous = pointOnCurve(curve, distances[index - 1] ?? 0);
    let distance = distances[index] ?? previous.y;
    let point = pointOnCurve(curve, distance);
    while (previous.y - point.y < MIN_WAYPOINT_Y_GAP && distance < limit) {
      distance = Math.min(limit, distance + step);
      point = pointOnCurve(curve, distance);
    }
    distances[index] = distance;
  }
  return distances;
};

export const placeWaypoints = (curve: readonly TrailPoint[], count: number): readonly TrailPoint[] =>
  spreadWaypointDistances(curve, count).map((distance) => pointOnCurve(curve, distance));

const sampleCurve = (curve: readonly TrailPoint[], total: number) => {
  const samples: { distance: number; point: TrailPoint }[] = [];
  for (let step = 0; step <= SAMPLE_COUNT; step += 1) {
    const distance = total * (step / SAMPLE_COUNT);
    samples.push({ distance, point: pointOnCurve(curve, distance) });
  }
  return samples;
};

// Green runs up through the last completed waypoint, amber through the last in-progress
// one, and a dashed blue line takes whatever is left up to the summit.
export const trailStroke = (curve: readonly TrailPoint[], bands: readonly TrailBand[]): TrailStroke => {
  const total = curveLength(curve);
  const distances = spreadWaypointDistances(curve, bands.length);
  let completeEnd = -1;
  let progressEnd = -1;
  let allComplete = bands.length > 0;
  bands.forEach((band, index) => {
    if (band !== "complete") {
      allComplete = false;
    }
    if (band === "complete") {
      completeEnd = distances[index] ?? completeEnd;
    }
    if (band === "progress") {
      progressEnd = distances[index] ?? progressEnd;
    }
  });
  const bandAt = (distance: number): TrailBand => {
    if (allComplete) {
      return "complete";
    }
    if (completeEnd >= 0 && distance <= completeEnd) {
      return "complete";
    }
    if (progressEnd >= 0 && distance <= progressEnd) {
      return "progress";
    }
    return "upcoming";
  };
  const buckets: Record<TrailBand, TrailPoint[]> = { complete: [], progress: [], upcoming: [] };
  let previous: TrailBand | null = null;
  for (const sample of sampleCurve(curve, total)) {
    const band = bandAt(sample.distance);
    if (previous !== null && previous !== band) {
      buckets[previous].push(sample.point);
    }
    buckets[band].push(sample.point);
    previous = band;
  }
  return buckets;
};

export const pointList = (points: readonly TrailPoint[]) =>
  points.map((point) => point.x.toFixed(2) + "," + point.y.toFixed(2)).join(" ");
