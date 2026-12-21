import type { Place } from "../data/places";
import { hoursLabel } from "./access";
import { capacity, level, reading } from "./occupancy";
import { clock, days, firstHour, hours, isForecast, lastHour, now, timeStep, today } from "./time";

function heatCell(venue: Place, day: number, hour: number, room?: string) {
  const value = reading(venue, day, hour, room);
  const future = value !== null && isForecast(day, hour);
  const current = day === today && hour === now;

  const status = level(value);
  const timing = current ? "Now" : future ? "Forecast" : "";
  const amount = value === null ? "" : capacity(value);

  return {
    hour,
    value,
    future,
    current,
    status,
    label: [days[day], clock(hour), timing, status, amount].filter(Boolean).join(" · "),
    strength: value === null ? undefined : 48 + Math.round(value / 2) + "%",
  };
}

// Build the 252 cells once per venue and floor. Scrubbing only looks up one cell.
export function weeklyReadings(venue: Place, room?: string) {
  return days.map((name, index) => ({
    name,
    index,
    access: hoursLabel(venue, index),
    cells: hours.map((hour) => heatCell(venue, index, hour, room)),
  }));
}

export type HeatRow = ReturnType<typeof weeklyReadings>[number];

export function hourAtPointer(x: number, width: number) {
  if (width <= 0) return firstHour;

  const column = Math.floor((x / width) * hours.length);
  return hours[Math.max(0, Math.min(hours.length - 1, column))]!;
}

export function hourForKey(key: string, hour: number) {
  switch (key) {
    case "Home":
      return firstHour;
    case "End":
      return lastHour;
    case "ArrowUp":
    case "ArrowRight":
      return Math.min(lastHour, hour + timeStep);
    case "ArrowDown":
    case "ArrowLeft":
      return Math.max(firstHour, hour - timeStep);
  }
}
