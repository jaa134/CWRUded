import { eventsById } from "../data/events";
import { findPlace } from "../data/places";
import { breakdowns } from "../data/spaces";
import { days } from "./time";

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
// A visit is the same whether it came from the planner or a suggested spot.
export function visitId({
  day,
  start,
  end,
  location,
  space,
}: Pick<Slot, "day" | "start" | "end" | "location" | "space">) {
  return ["visit", day, Math.round(start * 60), Math.round(end * 60), location, space]
    .filter((x) => x !== undefined)
    .join("-");
}

export function restorePlan(entries: unknown): Slot[] {
  if (!Array.isArray(entries)) return [];
  const slots = new Map<string, Slot>();
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    if (entry.event === true) {
      const event = eventsById.get(entry.id);
      if (event) slots.set(event.id, { ...event, event: true });
      continue;
    }
    const { day, start, end, location, space, title } = entry;
    const p = findPlace(location);
    if (
      !p ||
      !Number.isInteger(day) ||
      !days[day] ||
      typeof title !== "string" ||
      !title.trim() ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < p.open ||
      end > p.close ||
      start >= end ||
      (space !== undefined && !breakdowns[location]?.spaces.some((s) => s.name === space))
    )
      continue;
    // Older builds used separate IDs for manual visits and recommendations.
    const id = visitId(entry);
    if (!slots.has(id)) slots.set(id, { id, day, start, end, location, space, title });
  }
  return [...slots.values()].sort(byTime);
}

export const byTime = (a: Slot, b: Slot) => a.day - b.day || a.start - b.start;
export const conflict = (a: Slot, b: Slot) => a.id !== b.id && a.day === b.day && a.start < b.end && a.end > b.start;

// The plan is sorted by day and start time. Keep the latest ending visit
// so an activity entirely inside a longer one is flagged as well.
export function conflictingIds(schedule: readonly Slot[]) {
  const conflicts = new Set<string>();
  let latest: Slot | undefined;
  for (const entry of schedule) {
    if (latest && conflict(latest, entry)) {
      conflicts.add(latest.id);
      conflicts.add(entry.id);
    }
    if (!latest || latest.day !== entry.day || latest.end < entry.end) latest = entry;
  }
  return conflicts;
}
