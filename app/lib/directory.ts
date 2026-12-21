import { matchesLayers, type Layer } from "../data/layers";
import { locations } from "../data/locations";
import { places, type Activity, type Amenity, type Place } from "../data/places";
import { breakdowns } from "../data/spaces";
import { level } from "./occupancy";

export const sortOrders = ["Recommended", "Quietest", "Busiest", "Name"] as const;

interface DirectoryFilters {
  search: string;
  activity: Activity | "All";
  order: (typeof sortOrders)[number];
  open: boolean;
  quiet: boolean;
  floors: boolean;
  amenities: Amenity[];
}

export function initialFilters(): DirectoryFilters {
  return { search: "", activity: "All", order: "Recommended", open: false, quiet: false, floors: false, amenities: [] };
}

// Normalize static campus metadata once, independently of the clock.
const directory = places.map((place) => {
  const listing = breakdowns[place.id];
  const location = locations[place.id];

  const text = [
    place.name,
    place.aliases,
    location?.code,
    location?.address,
    place.area,
    ...place.activities,
    ...(listing?.spaces.flatMap(({ name, detail }) => [name, detail]) ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return { place, text, hasFloors: listing?.type === "Floor" };
});

export function searchPlaces(filters: DirectoryFilters, read: (place: Place) => number | null, layers: Layer[] = []) {
  const { activity, amenities, floors, open, quiet, order } = filters;
  const terms = filters.search.toLowerCase().split(/\s+/).filter(Boolean);
  const sortByCrowd = order === "Quietest" || order === "Busiest";

  const matches: Place[] = [];
  const scores = new Map<Place, number>();

  for (const { place, text, hasFloors } of directory) {
    if (!matchesLayers(place, layers)) continue;
    if (activity !== "All" && !place.activities.includes(activity)) continue;
    if (floors && !hasFloors) continue;
    if (!terms.every((term) => text.includes(term))) continue;
    if (!amenities.every((amenity) => place.amenities.includes(amenity))) continue;

    // Only subscribe the list to timeline changes when it depends on occupancy.
    if (open || quiet || sortByCrowd) {
      const value = read(place);
      if (open && value === null) continue;
      if (quiet && level(value) !== "Quiet") continue;

      // Closed locations sort last in either direction.
      if (sortByCrowd) scores.set(place, value === null ? 101 : order === "Quietest" ? value : -value);
    }

    matches.push(place);
  }

  if (order === "Name") matches.sort((a, b) => a.name.localeCompare(b.name));
  if (sortByCrowd) matches.sort((a, b) => scores.get(a)! - scores.get(b)!);

  return matches;
}
