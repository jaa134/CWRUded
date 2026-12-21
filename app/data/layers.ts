import type { Place } from "./places";

// Example facilities near each venue, independent of its live selection or hours.
const facilities = {
  Restrooms: [
    "ksl",
    "tink",
    "veale",
    "thwing",
    "leutner",
    "nord",
    "pbl",
    "wyant",
    "fribley",
    "think",
    "wade",
    "art",
    "garden",
    "tomlinson",
    "gund",
    "sears",
    "hillel",
    "moca",
    "strosacker",
  ],

  Printers: [
    "ksl",
    "thwing",
    "nord",
    "gund",
    "sears",
    "pbl",
    "wade",
    "fribley",
    "think",
    "allen",
    "mather",
    "tomlinson",
    "wyant",
  ],

  "Water fountains": [
    "ksl",
    "tink",
    "thwing",
    "veale",
    "nord",
    "pbl",
    "field",
    "wyant",
    "fribley",
    "wade",
    "leutner",
    "strosacker",
    "onetoone",
    "tomlinson",
    "gund",
    "think",
  ],

  "Bike racks": [
    "ksl",
    "tink",
    "veale",
    "thwing",
    "leutner",
    "nord",
    "pbl",
    "wyant",
    "fribley",
    "think",
    "wade",
    "uptown",
    "cafe",
    "hillel",
    "art",
    "tomlinson",
    "moca",
    "den",
    "gund",
    "onetoone",
  ],

  "Parking nearby": [
    "tink",
    "veale",
    "pbl",
    "fribley",
    "wyant",
    "garden",
    "art",
    "severance",
    "samson",
    "maltz",
    "uptown",
    "moca",
    "think",
  ],
};

export const services = Object.keys(facilities) as (keyof typeof facilities)[];
export const activityLayers = ["Study", "Dining", "Fitness", "Outdoors"] as const;

export const layerNames = [...activityLayers, ...services] as const;

export type Layer = (typeof layerNames)[number];

export function hasLayer(p: Place, layer: Layer) {
  if (layer === "Study" || layer === "Dining" || layer === "Fitness" || layer === "Outdoors")
    return p.activities.includes(layer);

  return facilities[layer].includes(p.id);
}

export function matchesLayers(p: Place, layers: Layer[]) {
  return layers.length === 0 || layers.some((layer) => hasLayer(p, layer));
}
