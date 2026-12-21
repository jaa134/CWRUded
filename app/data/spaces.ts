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

// Several residence halls have the same layout for common spaces.
// The demo never models individual bedrooms or apartments.
const sharedRooms: Breakdown = {
  type: "Area",
  spaces: [
    zone("Lounge", "1st floor · TV seating", [2, 6, 9]),
    zone("Game table", "1st floor · Recreation", [-10, -9, 5]),
    zone("Laundry", "1st floor · Laundry room", [8, 3, -14]),
  ],
};
function sharedFloors(studyRooms = false): Breakdown {
  const lounge = studyRooms ? "Lounge & study rooms" : "Common lounge";
  return {
    type: "Floor",
    spaces: [
      zone("1st floor", studyRooms ? "Games & study rooms" : "TV lounge & games", [10, 14, 16]),
      zone("2nd floor", lounge, [-2, 1, -7]),
      zone("3rd floor", lounge, [-3, -7, 2]),
      zone("4th floor", lounge, [-5, -8, -11]),
    ],
  };
}
const lounges = sharedFloors();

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
      zone("3rd floor", "Rooms 301 & 302", [4, -3, -8]),
    ],
  },
  nord: {
    type: "Floor",
    spaces: [
      zone("Basement", "Lounge seating", [-9, -12, 8], true),
      zone("1st floor", "Study lounge", [8, 13, 6], true),
      zone("2nd floor", "Rooms 204, 206, 211, 212 & 213", [5, 8, -9]),
      zone("3rd floor", "Lobby & room 356", [1, -1, -14]),
      zone("4th floor", "Rooms 400 & 410", [-3, -3, -7]),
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
      zone("Lower level", "Rooms A09, A11 & A13", [5, 3, -12]),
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
    guide: "https://case.edu/weatherhead/about/facilities/peter-b-lewis-building/study-rooms",
    spaces: [
      zone("Basement", "West elevators", [-3, 0, -4]),
      zone("1st floor", "Atrium", [11, 15, 11], true),
      zone("2nd floor", "Study rooms", [-2, -6, 8], true),
      zone("3rd floor", "Classrooms", [6, 11, -10]),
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
    spaces: [
      zone("Ground floor", "Classrooms A57–A64", [-2, -5, -8]),
      zone("1st floor", "Rooms 157 & 158", [4, 10, -2]),
      zone("2nd floor", "Ben’s Place", [8, 16, -6], true),
      zone("3rd floor", "Law library", [-8, -16, 6], true),
    ],
  },
  bingham: {
    type: "Floor",
    spaces: [
      zone("Ground floor", "B03 & B32 corridors", [6, -8, -6]),
      zone("1st floor", "Rooms 104 & 140", [8, 12, 4]),
      zone("2nd floor", "Room 240 corridor", [-2, 6, 8]),
      zone("3rd floor", "Rooms 304 & 305", [-12, -10, -6]),
    ],
  },
  awsmith: {
    type: "Floor",
    spaces: [
      zone("Ground floor", "Rooms 01 & 29", [-2, -4, 5]),
      zone("1st floor", "Elevator lobby", [6, 9, -3]),
      zone("2nd floor", "Elevator lobby", [-6, -9, 3]),
      zone("3rd floor", "Room 349", [8, 4, -7]),
    ],
  },
  millis: {
    type: "Floor",
    spaces: [
      zone("Ground floor", "North elevators", [7, 10, 3]),
      zone("3rd floor", "North elevators", [-7, -10, -3]),
      zone("5th floor", "Room 507 corridor", [-4, -7, 1]),
    ],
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
  sears: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Student services", [12, 16, -11]),
      zone("3rd floor", "Rooms 315 & 323", [-2, 3, 6]),
      zone("4th floor", "Room 439", [-6, -9, 1]),
      zone("5th floor", "Classrooms 541–548", [-4, -10, 4]),
    ],
  },
  glennan: {
    type: "Floor",
    spaces: [
      zone("3rd floor", "Room 313", [8, 5, -8]),
      zone("4th floor", "Rooms 400 & 408", [1, 8, 4]),
      zone("7th floor", "Room 716", [-9, -13, 4]),
    ],
  },
  rockefeller: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Passage to Strosacker", [12, 8, 5]),
      zone("3rd floor", "Classrooms 301–309", [0, 6, -8]),
      zone("4th floor", "Hallway", [-12, -14, 3]),
    ],
  },
  olin: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Entrance lobby", [11, 9, -7]),
      zone("3rd floor", "Rooms 305 & 306", [-2, 4, 2]),
      zone("7th floor", "Room 709", [-9, -13, 5]),
    ],
  },
  clark: {
    type: "Floor",
    spaces: [
      zone("Ground floor", "Lower entrance", [3, -6, -2]),
      zone("1st floor", "Rooms 103, 104 & 110", [10, 15, 3]),
      zone("2nd floor", "Rooms 205 & 210", [-5, -1, 9]),
      zone("3rd floor", "Rooms 302, 308 & 309", [-8, -8, -10]),
    ],
  },
  haydn: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Room 102", [10, 12, -5]),
      zone("2nd floor", "Room 207", [-2, -3, 10]),
      zone("3rd floor", "Rooms 311 & 312", [-8, -9, -5]),
    ],
  },
  mather: {
    type: "Floor",
    spaces: [zone("Lower level", "Room 02", [-7, -11, 4]), zone("1st floor", "Room 107", [7, 11, -4])],
  },
  kent: {
    type: "Floor",
    spaces: [zone("Ground floor", "Entry hall", [-3, -9, 6]), zone("1st floor", "Rooms 119 & 123", [3, 9, -6])],
  },
  strosacker: {
    type: "Area",
    spaces: [zone("Main seating", "Lecture hall", [7, 11, 8]), zone("Balcony", "Upper seating", [-7, -11, -8])],
  },
  alumni: {
    type: "Floor",
    spaces: [zone("1st floor", "Welcome area", [8, 14, -6]), zone("2nd floor", "Meeting spaces", [-8, -14, 6])],
  },
  allen: {
    type: "Floor",
    guide: "https://case.edu/chslibrary/about-us/allen-memorial-medical-library",
    spaces: [
      zone("1st floor", "Entrance & lobby", [11, 7, -3]),
      zone("2nd floor", "Reading room", [-4, -6, 5], true),
      zone("3rd floor", "Dittrick collections", [-7, -1, -2]),
    ],
  },
  samson: {
    type: "Floor",
    guide: "https://hec.case.edu/campus-information/dining-and-study-spaces",
    spaces: [
      zone("1st floor", "Atrium & café", [12, 19, -12]),
      zone("2nd floor", "Health Education Campus Library", [-8, -6, 13]),
      zone("3rd floor", "Clinical learning spaces", [3, -4, -8]),
      zone("4th floor", "Student learning commons", [-7, -9, 7]),
    ],
  },
  maltz: {
    type: "Area",
    guide: "https://case.edu/maltzcenter/",
    spaces: [
      zone("Silver Hall", "Main seating", [6, 8, 19]),
      zone("Balcony", "Silver Hall upper seating", [-10, -14, -7]),
      zone("Roe Green Theatre", "Theater seating", [4, 6, -12]),
    ],
  },
  memorial: {
    type: "Floor",
    spaces: [zone("1st floor", "Room 125", [9, 13, -3]), zone("2nd floor", "Room 225", [-9, -13, 3])],
  },
  guilford: {
    type: "Floor",
    spaces: [zone("1st floor", "Parlor", [8, 11, 4]), zone("3rd floor", "Rooms 301, 317 & 323", [-8, -11, -4])],
  },
  dively: {
    type: "Floor",
    guide: "https://case.edu/weatherhead/about/facilities/george-s-dively-building",
    spaces: [
      zone("1st floor", "Lobby & dining", [6, 16, -7]),
      zone("2nd floor", "Lobby & seminar rooms", [-6, -16, 7]),
    ],
  },
  wickenden: {
    type: "Floor",
    spaces: [zone("Ground floor", "Entrance", [8, 11, -3]), zone("3rd floor", "Room 321 corridor", [-8, -11, 3])],
  },
  denison: {
    type: "Area",
    guide: "https://case.edu/artsci/music/about/facilities-policies/buildings-access/denison-hall",
    spaces: [
      zone("Rehearsal halls", "Ensembles", [-12, 7, 15]),
      zone("Practice rooms", "Individual practice", [12, -7, -15]),
    ],
  },
  research: {
    type: "Area",
    spaces: [zone("Seminar rooms", "1223A & 1223B", [12, -6, 9]), zone("Auditorium", "Room 1413", [-12, 6, -9])],
  },
  community: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Rooms 105, 106, 107 & 108", [7, 13, -5]),
      zone("2nd floor", "Poverty Center", [-7, -13, 5]),
    ],
  },
  hillel: {
    type: "Area",
    spaces: [
      zone("Study rooms", "Rooms 001, 002 & 004", [8, -12, 4]),
      zone("Gathering space", "Group seating", [-1, -5, 8]),
      zone("Dining", "Shared tables", [-7, 17, -12]),
    ],
  },
  clarke: {
    type: "Floor",
    spaces: [
      zone("Basement", "Kitchen & lounge", [8, 14, 5]),
      zone("1st floor", "TV lounge & games", [15, 9, 20]),
      zone("2nd floor", "Lounge & kitchenette", [8, 11, 3]),
      zone("3rd floor", "Common lounge", [-3, -6, -4]),
      zone("4th floor", "Common lounge", [2, -4, -6]),
      zone("5th floor", "Common lounge", [-8, -2, -3]),
      zone("6th floor", "Common lounge", [-7, -4, 3]),
      zone("7th floor", "Common lounge", [-4, -10, -4]),
      zone("8th floor", "Common lounge", [-1, 1, 2]),
      zone("9th floor", "Common lounge", [-6, -6, -2]),
      zone("10th floor", "Common lounge", [-5, -4, -8]),
      zone("11th floor", "Common lounge", [1, 1, -6]),
    ],
  },
  jones: {
    type: "Floor",
    spaces: [
      zone("1st floor", "Lobby & classroom", [12, 16, -9]),
      zone("2nd floor", "TV lounge & laundry", [5, 3, 12]),
      zone("3rd floor", "Study rooms", [-4, -9, 3]),
      zone("4th floor", "Study rooms", [-9, -3, 2]),
      zone("5th floor", "Study rooms", [-4, -7, -8]),
    ],
  },
  taft: lounges,
  taplin: sharedFloors(true),
  cutter: lounges,
  smith: lounges,
  pierce: lounges,
  hitchcock: lounges,
  storrs: lounges,
  cutler: lounges,
  norton: sharedRooms,
  raymond: sharedRooms,
  sherman: sharedRooms,
  tyler: sharedRooms,
  howe: sharedRooms,
  staley: sharedRooms,
  tippit: sharedRooms,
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
