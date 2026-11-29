import type { ScoutsPins } from "./model";

export const togglePin = (pins: ScoutsPins, youthId: string, adventureId: string): ScoutsPins => {
  const current = pins.youth.find((item) => item.youthId === youthId);
  const ids = current?.adventureIds ?? [];
  const adventureIds = ids.includes(adventureId) ? ids.filter((id) => id !== adventureId) : [...ids, adventureId];
  const youth = current
    ? pins.youth.map((item) => (item.youthId === youthId ? { ...item, adventureIds } : item))
    : [...pins.youth, { adventureIds, youthId }];
  return { schemaVersion: 1, youth };
};
