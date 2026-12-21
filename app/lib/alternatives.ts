import { places, type Place } from "../data/places";
import { canVisit } from "./access";
import { crowd, reading, rooms } from "./occupancy";
import { walkingMinutes } from "./walking";

interface Alternative {
  place: Place;
  minutes: number;
  arrival: number;
  value: number;
  room?: string;
}

function quietestStudySpace(place: Place, day: number, arrival: number, overall: number) {
  let value = overall;
  let room: string | undefined;

  for (const candidate of rooms(place, day, arrival, overall)) {
    if (!candidate.study || candidate.level === null || candidate.level >= value) continue;

    value = candidate.level;
    room = candidate.name;
  }

  return { value, room };
}

function compareOptions(a: Alternative, b: Alternative) {
  // Prefer walks of five minutes or less. Within each group a minute of
  // walking costs the same as five percentage points of occupancy.
  const group = Number(a.minutes > 5) - Number(b.minutes > 5);
  return group || (a.minutes - b.minutes) * 5 + a.value - b.value;
}

export function alternatives(origin: Place, day: number, time: number, space?: string) {
  const current = reading(origin, day, time, space);
  const activity = origin.activities[0] === "Housing" ? "Study" : origin.activities[0]!;
  const matches: Alternative[] = [];

  for (const place of places) {
    if (place.id === origin.id || place.access || !place.activities.includes(activity)) continue;

    const minutes = walkingMinutes(origin, place);
    const arrival = time + minutes / 60;
    if (minutes > 10 || !canVisit(place, day, arrival, arrival + 0.25)) continue;

    const overall = crowd(place, day, arrival)!;
    const choice = activity === "Study" ? quietestStudySpace(place, day, arrival, overall) : { value: overall };
    if (current !== null && choice.value >= current) continue;

    matches.push({ place, minutes, arrival, ...choice });
  }

  return matches.sort(compareOptions).slice(0, 3);
}
