import { place } from "../data/places";
import { crowd, level } from "./occupancy";
import { hours, today, now, isForecast } from "./time";

const colors = ["var(--plot-1)", "var(--plot-2)", "var(--plot-3)"];
export const comparisonLimit = colors.length;
const sampleSpacing = 20;
export const chartWidth = (hours.length - 1) * sampleSpacing;

function chartPath(samples: (number | null)[], day: number, future: boolean) {
  const points: string[] = [];
  let drawing = false;

  hours.forEach((hour, index) => {
    const value = samples[index];
    // Include Now on both segments so the forecast starts where the solid line ends.
    const boundary = day === today && hour === now;

    if (value == null || (!boundary && isForecast(day, hour) !== future)) {
      drawing = false;
      return;
    }

    points.push((drawing ? "L" : "M") + index * sampleSpacing + "," + (100 - value) * 2);
    drawing = true;
  });

  return points.join(" ");
}

// Build the full day once. Scrubbing the timeline moves the cursor and
// refreshes the readings without rebuilding the SVG paths.
export function trendSeries(ids: string[], day: number) {
  return ids.map((id, i) => {
    const destination = place(id);

    const samples = hours.map((h) => crowd(destination, day, h));

    return {
      destination,
      samples,
      past: chartPath(samples, day, false),
      future: chartPath(samples, day, true),
      color: colors[i]!,
    };
  });
}

export type TrendReading = ReturnType<typeof trendSeries>[number] & { occupancy: number | null };

export function sharedQuietTime(series: ReturnType<typeof trendSeries>, start: number) {
  return hours.find(
    (hour, index) => hour >= start && series.every((line) => level(line.samples[index] ?? null) === "Quiet"),
  );
}
