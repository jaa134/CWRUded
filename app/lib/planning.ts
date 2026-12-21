import { type Activity, type Amenity, type Place, place } from "../data/places";
import { type CampusEvent, events } from "../data/events";
import { breakdowns } from "../data/spaces";
import { crowd, reading, rooms, level } from "./occupancy";
import { visitId } from "./schedule";
import { hours, timeStep } from "./time";
import { walkingMinutes } from "./walking";
import { noise } from "./insights";
import { canVisit } from "./access";

export type Preferences = {
  activity: Activity | "Any";
  amenities: Amenity[];
  day: number;
  start: number;
  duration: number;
  from: string;
  to: string;
  quiet: boolean;
  lowNoise?: boolean;
};

function meetsPreferences(destination: Place, prefs: Preferences) {
  return (
    !destination.access &&
    (prefs.activity === "Any" || destination.activities.includes(prefs.activity)) &&
    prefs.amenities.every((amenity) => destination.amenities.includes(amenity))
  );
}

export function matchSpot(destination: Place, prefs: Preferences) {
  if (!meetsPreferences(destination, prefs)) return;

  const before = prefs.quiet ? 0 : walkingMinutes(place(prefs.from), destination);
  const after = prefs.quiet ? 0 : walkingMinutes(destination, place(prefs.to));
  const minutes = prefs.duration - before - after;

  if (minutes < 10) return;

  const start = prefs.start + before / 60;
  const end = prefs.start + (prefs.duration - after) / 60;

  if (!canVisit(destination, prefs.day, start, end)) return;

  const spaces = prefs.quiet && prefs.activity === "Study" ? breakdowns[destination.id]?.spaces : undefined;
  const candidates = spaces?.flatMap((room, index) => (room.study ? [{ index, name: room.name, peak: 0 }] : [])) ?? [];
  let peak = 0;

  function sample(value: number | null, time: number, area?: string) {
    if (prefs.quiet && prefs.lowNoise && noise(destination, prefs.day, time, value, area) !== "Quiet") return Infinity;
    return value ?? Infinity;
  }

  // A single floor must stay quiet for the whole visit. Sample all candidates
  // together and stop once every option has exceeded the quiet threshold.
  for (let minute = 0; minute < minutes; minute++) {
    const time = start + minute / 60;
    const overall = crowd(destination, prefs.day, time);
    peak = Math.max(peak, sample(overall, time));

    if (candidates.length) {
      const levels = rooms(destination, prefs.day, time, overall);

      for (const candidate of candidates) {
        candidate.peak = Math.max(candidate.peak, sample(levels[candidate.index]?.level ?? null, time, candidate.name));
      }
    }

    if (prefs.quiet && level(peak) !== "Quiet" && candidates.every((option) => level(option.peak) !== "Quiet")) return;
  }

  let space: string | undefined;

  for (const candidate of candidates) {
    if (candidate.peak < peak) {
      peak = candidate.peak;
      space = candidate.name;
    }
  }

  const id = visitId({ day: prefs.day, start, end, location: destination.id, space });

  return { id, destination, space, start, end, peak, before, after, minutes };
}

export function possibleEvents(prefs: Preferences): CampusEvent[] {
  const from = place(prefs.from);
  const to = place(prefs.to);

  return events.filter((event) => {
    if (event.day !== prefs.day) return false;

    const destination = place(event.location);

    return (
      meetsPreferences(destination, prefs) &&
      canVisit(destination, prefs.day, event.start, event.end) &&
      event.start >= prefs.start + walkingMinutes(from, destination) / 60 &&
      event.end <= prefs.start + (prefs.duration - walkingMinutes(destination, to)) / 60
    );
  });
}

export function nextQuietTime(p: Place, day: number, time: number, space?: string) {
  return hours.find(
    (h) => h > time && canVisit(p, day, h, h + timeStep) && level(reading(p, day, h, space)) === "Quiet",
  );
}
