export const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const longDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const now = 12.5;
export const today = 2;

export const dayLabel = (day: number) => days[day] + ", Sep " + (14 + day);

export function clock(time: number, compact = false) {
  const mins = Math.round(time * 60);
  const hour = Math.floor(mins / 60) % 24;

  return (
    (hour % 12 || 12) +
    (compact && mins % 60 === 0 ? "" : ":" + String(mins % 60).padStart(2, "0")) +
    " " +
    (hour < 12 ? "AM" : "PM")
  );
}

// The simulated clock stays fixed when the user explores a different time.
export const isForecast = (day: number, time: number) => day > today || (day === today && time > now);

export const firstHour = 6;
export const lastHour = 23.5;
export const timeStep = 0.5;

export const hours = Array.from({ length: (lastHour - firstHour) / timeStep + 1 }, (_, i) => firstHour + i * timeStep);

export function timePosition(hour: number) {
  return ((hour - firstHour) / (lastHour - firstHour)) * 100 + "%";
}

export function timeAt(position: number) {
  const fraction = Math.max(0, Math.min(1, position));
  return hours[Math.round(fraction * (hours.length - 1))]!;
}
