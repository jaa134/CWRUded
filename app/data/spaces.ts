import { activeEvents, crowd, type Place } from "./campus";

interface Space {
  name: string;
  detail: string;
  // Relative demand at 8 am, noon and 8 pm in the sample week.
  demand: [number, number, number];
  study?: boolean;
}

type Breakdown = { type: "Floor" | "Area"; spaces: Space[]; guide?: string };
const zone = (name: string, detail: string, demand: Space["demand"], study = false): Space => ({
  name,
  detail,
  demand,
  study,
});

export const breakdowns: Record<string, Breakdown | undefined> = {
  ksl: {
    type: "Floor",
    guide: "https://case.edu/library/spaces/interactive-map",
    spaces: [
      zone("Basement", "Lower level · Study rooms", [-4, -7, -8], true),
      zone("1st floor", "Café & collaboration tables", [14, 24, 6], true),
      zone("2nd floor", "Study tables & whiteboards", [4, 4, 12], true),
      zone("3rd floor", "Quiet study & carrels", [-14, -21, -10], true),
    ],
  },
  tink: {
    type: "Floor",
    guide: "https://case.edu/universitycenter/",
    spaces: [
      zone("1st floor", "Dining & Smith Commons", [9, 19, -7], true),
      zone("2nd floor", "Ballroom & meeting spaces", [-9, -19, 7]),
    ],
  },
  thwing: {
    type: "Floor",
    guide: "https://case.edu/studentlife/studentcenters/programming-spaces/thwing-student-center",
    spaces: [
      zone("Basement", "Lounge", [-5, -8, 7], true),
      zone("1st floor", "Atrium & seating", [10, 17, -4], true),
      zone("2nd floor", "Ballroom", [-5, -9, 8]),
    ],
  },
  nord: {
    type: "Floor",
    spaces: [
      zone("Basement", "Lounge seating", [-9, -12, 8], true),
      zone("1st floor", "Study lounge", [8, 13, 6], true),
      zone("3rd floor", "Lobby", [1, -1, -14]),
      zone("5th floor", "Study space", [-11, -16, -10], true),
    ],
  },
  think: {
    type: "Floor",
    guide: "https://case.edu/thinkbox/about",
    spaces: [
      zone("1st floor", "Community", [11, 3, -8]),
      zone("2nd floor", "Collaboration", [-9, 12, 3], true),
      zone("3rd floor", "Prototyping", [13, 18, 10]),
      zone("4th floor", "Fabrication", [5, 8, 2]),
      zone("5th floor", "Project space", [-5, -2, 20]),
      zone("6th floor", "Entrepreneurship", [-3, -13, -11]),
      zone("7th floor", "Startup incubator", [-12, -26, -16]),
    ],
  },
  cafe: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Lobby & seating", [10, 19, -2], true),
      zone("7th floor", "Study space", [-10, -19, 2], true),
    ],
  },
  wyant: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Weight room", [18, -5, 19]),
      zone("2nd floor", "Gray Study Commons", [-18, 5, -19], true),
    ],
  },
  fribley: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Dining hall", [18, 19, 12]),
      zone("2nd floor", "Meeting rooms & lounges", [-18, -19, -12], true),
    ],
  },
  tomlinson: {
    type: "Floor",
    spaces: [zone("1st floor", "Café & dining", [15, 23, 2]), zone("2nd floor", "Study seating", [-15, -23, -2], true)],
  },
  veale: {
    type: "Area",
    spaces: [
      zone("Courts", "Basketball & badminton", [-5, 5, 12]),
      zone("Track", "Indoor running", [9, -2, -12]),
      zone("Fitness room", "Strength & cardio", [4, 3, 6]),
    ],
  },
  pbl: {
    type: "Floor",
    spaces: [
      zone("Basement", "West elevators", [-3, 0, -4]),
      zone("1st floor", "Atrium", [11, 15, 11], true),
      zone("4th floor", "Elevator lounge", [-4, -6, -2], true),
      zone("5th floor", "Study seating", [-4, -9, -5], true),
    ],
  },
  mandel: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Entrance & lobby", [11, 12, 6]),
      zone("2nd floor", "Tables & counters", [-2, 3, -8], true),
      zone("3rd floor", "Lounge seating", [-9, -15, 2], true),
    ],
  },
  gund: {
    type: "Floor",
    spaces: [zone("2nd floor", "Ben’s Place", [8, 16, -6], true), zone("3rd floor", "Law library", [-8, -16, 6], true)],
  },
  bingham: {
    type: "Floor",
    spaces: [
      zone("Ground floor", "B03 & B32 corridors", [6, -8, -6]),
      zone("1st floor", "Room 104 corridor", [8, 12, 4]),
      zone("2nd floor", "Hallway", [-2, 6, 8]),
      zone("3rd floor", "Hallway", [-12, -10, -6]),
    ],
  },
  awsmith: {
    type: "Floor",
    spaces: [zone("1st floor", "Elevator lobby", [6, 9, -3]), zone("2nd floor", "Elevator lobby", [-6, -9, 3])],
  },
  millis: {
    type: "Floor",
    spaces: [zone("Ground floor", "North elevators", [7, 10, 3]), zone("3rd floor", "North elevators", [-7, -10, -3])],
  },
  leutner: {
    type: "Area",
    spaces: [
      zone("Dining hall", "Meal service", [11, 16, -14]),
      zone("Knight Bytes", "Late dining & seating", [-11, -16, 14]),
    ],
  },
  lagoon: {
    type: "Area",
    spaces: [zone("South steps", "Lakeside seating", [6, -2, 8]), zone("West lawn", "Open grass", [-6, 2, -8])],
  },
  field: {
    type: "Area",
    spaces: [zone("Field", "Playing surface", [13, 10, 4]), zone("Stands", "Spectator seating", [-13, -10, -4])],
  },
  uptown: {
    type: "Area",
    spaces: [zone("Euclid Avenue", "Dining strip", [12, 13, 6]), zone("Courtyard", "Outdoor seating", [-12, -13, -6])],
  },
  onetoone: {
    type: "Area",
    spaces: [zone("Weight room", "Strength equipment", [4, 10, 14]), zone("Studio", "Group classes", [-4, -10, -14])],
  },
  wade: {
    type: "Area",
    spaces: [zone("Lounge", "Common seating", [6, 15, 8]), zone("Study room", "Group work", [-6, -15, -8], true)],
  },
};

// Treat the featured spaces as equal capacity in the demo. Redistribute overflow
// so even very busy or very quiet buildings stay consistent with the map.
export function rooms(p: Place, day: number, time: number) {
  const spaces = breakdowns[p.id]?.spaces ?? [];
  if (!spaces.length) return [];
  const total = crowd(p, day, time);
  const events = activeEvents(p, day, time);
  const values = spaces.map(({ name, demand }) => {
    const [am, mid, pm] = demand;
    const offset =
      time < 12 ? mid + (am - mid) * Math.min(1, (12 - time) / 4) : mid + (pm - mid) * Math.min(1, (time - 12) / 8);
    const boost = events.reduce((sum, e) => sum + (e.room.startsWith(name) ? e.boost : 0), 0);
    return offset + boost;
  });
  const counts = values.map(() => 0);
  let available = (total ?? 0) * spaces.length;
  let pending = values.map((_, i) => i);
  while (pending.length) {
    const shift = (available - pending.reduce((n, i) => n + values[i]!, 0)) / pending.length;
    const remaining: number[] = [];
    for (const i of pending) {
      const v = shift + values[i]!;
      counts[i] = Math.max(1, Math.min(99, v));
      if (v <= 1 || v >= 99) available -= counts[i]!;
      else remaining.push(i);
    }
    if (remaining.length === pending.length) break;
    pending = remaining;
  }
  return spaces.map((space, i) => ({ ...space, level: total === null ? null : Math.round(counts[i]!) }));
}

export function reading(p: Place, day: number, time: number, space?: string) {
  return space ? (rooms(p, day, time).find((r) => r.name === space)?.level ?? null) : crowd(p, day, time);
}
