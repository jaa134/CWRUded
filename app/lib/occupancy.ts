import { closingTime } from "./access";
import { activeEvents } from "../data/events";
import type { Place } from "../data/places";
import { breakdowns } from "../data/spaces";

export const knots = [6, 8, 10, 11.5, 12.5, 14, 16, 17.5, 19, 20.5, 22, 24];
const weekdayFactors = [0.94, 1.04, 1, 1.07, 0.85];

export function typical(p: Place, day: number, time: number) {
  if (closingTime(p, day, time) === undefined) return null;

  const i = knots.findIndex((k) => k > time);
  const ratio = (time - knots[i - 1]!) / (knots[i]! - knots[i - 1]!);
  const n = p.profile[i - 1]! * (1 - ratio) + p.profile[i]! * ratio;

  const factor = day >= 5 ? (p.activities[0] === "Study" ? 0.52 : 0.89) : weekdayFactors[day]!;

  return Math.max(3, Math.min(99, Math.round(n * factor)));
}

export function crowd(p: Place, day: number, time: number) {
  const base = typical(p, day, time);
  if (base === null) return null;

  const delta = activeEvents(p, day, time).reduce((sum, e) => sum + e.boost, 0);
  return Math.min(99, base + delta);
}

export const level = (n: number | null) => (n === null ? "Closed" : n < 40 ? "Quiet" : n < 70 ? "Moderate" : "Busy");

export const capacity = (n: number | null, forecast = false) =>
  n === null ? "Closed" : (forecast ? "≈\u00a0" : "") + n + "%";

// Treat the featured spaces as equal capacity in the demo. Redistribute overflow
// so even very busy or very quiet buildings stay consistent with the map.
export function rooms(
  p: Place,
  day: number,
  time: number,
  total = crowd(p, day, time),
  events = activeEvents(p, day, time),
) {
  const spaces = breakdowns[p.id]?.spaces ?? [];
  if (!spaces.length) return [];
  if (total === null) return spaces.map((space) => ({ ...space, level: null }));

  const values = spaces.map(({ name, demand }) => {
    const [am, mid, pm] = demand;

    const offset =
      time < 12 ? mid + (am - mid) * Math.min(1, (12 - time) / 4) : mid + (pm - mid) * Math.min(1, (time - 12) / 8);

    const boost = events.reduce((sum, e) => sum + (e.room.startsWith(name) ? e.boost : 0), 0);
    return offset + boost;
  });

  const counts = distributeDemand(values, total);
  return spaces.map((space, i) => ({ ...space, level: Math.round(counts[i]!) }));
}

// Clamp saturated rooms, then split the remaining demand across the others.
function distributeDemand(values: number[], total: number) {
  const counts = values.map(() => 0);
  let available = total * values.length;
  let pending = values.map((_, i) => i);

  while (pending.length) {
    const shift = (available - pending.reduce((n, i) => n + values[i]!, 0)) / pending.length;
    const remaining: number[] = [];

    for (const i of pending) {
      const v = shift + values[i]!;
      counts[i] = Math.max(1, Math.min(99, v));
      if (v <= 1 || v >= 99) available -= counts[i]!;
      else remaining.push(i);
    }

    if (remaining.length === pending.length) break;
    pending = remaining;
  }

  return counts;
}

export function typicalReading(p: Place, day: number, time: number, space?: string) {
  const usual = typical(p, day, time);
  if (!space) return usual;

  return rooms(p, day, time, usual, []).find((room) => room.name === space)?.level ?? null;
}

export function reading(p: Place, day: number, time: number, space?: string) {
  if (!space) return crowd(p, day, time);

  return rooms(p, day, time).find((room) => room.name === space)?.level ?? null;
}
