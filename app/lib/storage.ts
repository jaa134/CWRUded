import { findPlace } from "../data/places";
import { restorePlan, type Slot } from "./schedule";

export const storageKey = "cwruded-v1";

interface CampusData {
  saved: string[];
  plan: Slot[];
}

export function parseCampusData(raw: string | null): CampusData {
  const empty: CampusData = { saved: [], plan: [] };
  if (!raw) return empty;
  let data: unknown;

  try {
    data = JSON.parse(raw);
  } catch {
    // A damaged record can be replaced on the next save. Storage may still be writable.
    return empty;
  }

  if (!data || typeof data !== "object") return empty;
  const saved = new Set<string>();

  if ("saved" in data && Array.isArray(data.saved)) {
    for (const id of data.saved) {
      const place = findPlace(id);
      if (place) saved.add(place.id);
    }
  }

  return { saved: [...saved], plan: "plan" in data ? restorePlan(data.plan) : [] };
}
