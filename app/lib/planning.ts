import { breakdowns, reading } from "../data/spaces";
import { type Place, type CampusEvent, type Activity, events, place, crowd, hours } from "../data/campus";
export type Slot = {
  id: string;
  title: string;
  day: number;
  start: number;
  end: number;
  location: string;
  event?: boolean;
  space?: string;
};
export const conflict = (a: Slot, b: Slot) => a.id !== b.id && a.day === b.day && a.start < b.end && a.end > b.start;
export function walk(a: Place, b: Place) {
  return a === b ? 0 : Math.ceil((Math.hypot(a.x - b.x, a.y - b.y) * 1.25) / 76);
}
export type Preferences = {
  activity: Activity | "Any";
  extras: number[];
  day: number;
  start: number;
  duration: number;
  from: string;
  to: string;
  quiet: boolean;
};
export function matchSpot(p: Place, f: Preferences) {
  // People can plan their own visits, but we cannot assume they have access.
  if (p.access) return;
  if ((f.activity !== "Any" && !p.activities.includes(f.activity)) || !f.extras.every((a) => p.extras.includes(a)))
    return;
  const before = f.quiet ? 0 : walk(place(f.from), p);
  const after = f.quiet ? 0 : walk(p, place(f.to));
  if (f.duration - before - after < 10) return;
  const start = f.start + before / 60,
    end = f.start + (f.duration - after) / 60;
  if (start < p.open || end > p.close) return;
  const samples = Array.from({ length: f.duration - before - after }, (_, minute) => start + minute / 60);
  let peak = Math.max(...samples.map((h) => crowd(p, f.day, h) ?? 100));
  let space: string | undefined;
  if (f.quiet && f.activity === "Study") {
    for (const candidate of breakdowns[p.id]?.spaces ?? []) {
      if (!candidate.study) continue;
      const max = Math.max(...samples.map((h) => reading(p, f.day, h, candidate.name) ?? 100));
      if (max < peak) {
        peak = max;
        space = candidate.name;
      }
    }
  }
  if (f.quiet && peak >= 40) return;
  return { p, space, start, end, peak, before, after, minutes: f.duration - before - after };
}
export function possibleEvents(f: Preferences): CampusEvent[] {
  return events.filter((e) => {
    const p = place(e.location);
    return (
      e.day === f.day &&
      e.start >= f.start + walk(place(f.from), p) / 60 &&
      e.end <= f.start + (f.duration - walk(p, place(f.to))) / 60 &&
      (f.activity === "Any" || p.activities.includes(f.activity)) &&
      f.extras.every((a) => p.extras.includes(a))
    );
  });
}
export function quieter(p: Place, day: number, time: number, space?: string) {
  return hours.find((h) => h > time && h + 0.5 <= p.close && (reading(p, day, h, space) ?? 100) < 40);
}
