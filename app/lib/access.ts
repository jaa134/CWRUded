import type { Place } from "../data/places";
import { clock, days } from "./time";

type Window = [open: number, close: number];

// The demo models the part of each day visible on the timeline, 6 AM to midnight.
const weekends: Record<string, Window[]> = {
  ksl: [[9, 21]],
  tink: [[9, 22]],
  veale: [[9, 21]],
  thwing: [[10, 21]],
  leutner: [
    [9, 14],
    [16.5, 20],
  ],
  fribley: [
    [9, 14],
    [16.5, 20],
  ],
  adelbert: [],
  cafe: [],
  allen: [],
  alumni: [],
  community: [],
  bellflower: [],
};

export function accessHours(p: Place, day: number): Window[] {
  if (p.id === "ksl" && day === 6) return [[10, 24]];

  if (day >= 5) {
    const special = weekends[p.id];
    if (special) return special;

    if (p.activities[0] === "Study") {
      return [[Math.max(day === 5 ? 9 : 10, p.open), Math.min(18, p.close)]];
    }

    if (p.activities[0] === "Fitness") return [[9, 21]];
  }

  if (p.id === "leutner" || p.id === "fribley")
    return [
      [p.open, 14.5],
      [16.5, p.close],
    ];

  return [[p.open, p.close]];
}

export function periodLabels(p: Place, day: number) {
  const periods = accessHours(p, day);
  if (!periods.length) return ["Closed all day"];

  return periods.map(([open, close]) => clock(open, true) + " – " + clock(close, true));
}

export function hoursLabel(p: Place, day: number) {
  return periodLabels(p, day).join(" · ");
}

export function closingTime(p: Place, day: number, time: number) {
  return accessHours(p, day).find(([open, close]) => time >= open && time < close)?.[1];
}

export function canVisit(p: Place, day: number, start: number, end: number) {
  const close = closingTime(p, day, start);
  return close !== undefined && end > start && end <= close;
}

export function accessNotice(p: Place, day: number, time: number) {
  const close = closingTime(p, day, time);

  if (close !== undefined) {
    const minutes = Math.round((close - time) * 60);
    return minutes <= 60 ? "Closes in " + minutes + " min · " + clock(close) : "";
  }

  for (let offset = 0; offset <= 7; offset++) {
    const index = (day + offset) % 7;
    const next = accessHours(p, index).find(([open]) => offset > 0 || open > time);

    if (next) return "Opens " + (offset ? days[index] + " " : "") + clock(next[0]);
  }

  return "Closed";
}
