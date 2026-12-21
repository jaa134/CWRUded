import type { Place } from "../data/places";
import { activeEvents } from "../data/events";
import { crowd, reading, typicalReading } from "./occupancy";
import { timeStep } from "./time";

export const sounds = { Quiet: "Low", Moderate: "Medium", Busy: "High", Closed: "Closed" };

const noiseOffset = { Study: -18, Fitness: 29, Social: 15, Dining: 25, Housing: 0, Outdoors: -9 };

// Sound is a separate simulated signal. Conversation, workouts and group sessions
// carry more than the same number of people in a reading room.
export function noise(
  p: Place,
  day: number,
  time: number,
  value = crowd(p, day, time),
  space?: string,
): keyof typeof sounds {
  if (value === null) return "Closed";

  const activity = p.activities[0]!;
  const quietFloor = p.id === "ksl" && space === "3rd floor";
  const event = activeEvents(p, day, time).some((e) => !space || e.room.startsWith(space));

  const score = value * 0.7 + noiseOffset[activity] + (event ? 18 : 0) - (quietFloor ? 28 : 0);

  if (score < 26) return "Quiet";
  return score < 58 ? "Moderate" : "Busy";
}

export function insights(p: Place, day: number, time: number, space?: string) {
  const value = reading(p, day, time, space);
  const previous = reading(p, day, time - timeStep, space);
  const baseline = typicalReading(p, day, time, space);

  return {
    value,
    baseline,
    sound: sounds[noise(p, day, time, value, space)],
    change: value === null || previous === null ? null : value - previous,
    difference: value === null || baseline === null ? null : value - baseline,
  };
}
