import type { Place } from "./places";

export type CampusEvent = {
  id: string;
  title: string;
  location: string;
  day: number;
  start: number;
  end: number;
  room: string;
  description: string;
  boost: number;
};

type ScheduleEntry = [
  day: number,
  start: number,
  end: number,
  location: string,
  title: string,
  room: string,
  description: string,
  boost: number,
];

const schedule: ScheduleEntry[] = [
  [
    0,
    9,
    10,
    "cafe",
    "Coffee with a peer mentor",
    "1st floor",
    "Bring questions about your first semester and meet upperclass students.",
    12,
  ],

  [0, 11, 12, "gund", "Explore law school", "Main entrance", "Meet students and tour the law school.", 12],

  [
    0,
    12,
    14,
    "tink",
    "Student organization fair",
    "2nd floor · Ballroom",
    "Try a new club and meet the students who run it.",
    26,
  ],

  [
    0,
    17,
    18,
    "wyant",
    "Intro to strength training",
    "Training room",
    "Learn a beginner circuit with the recreation team.",
    9,
  ],

  [
    1,
    10,
    11.5,
    "think",
    "Laser cutting basics",
    "3rd floor · Prototyping",
    "Learn to turn a vector drawing into a wooden keychain.",
    15,
  ],

  [1, 12, 13, "harkness", "Lunchtime recital", "Chapel", "Hear chamber music performed by student ensembles.", 25],
  [1, 13, 15, "nord", "Calculus drop-in hours", "Study lounge", "Work through problem sets with a peer tutor.", 14],

  [
    1,
    18,
    20,
    "thwing",
    "Board game night",
    "1st floor · Atrium",
    "Find a table for a quick card game or a longer strategy game.",
    28,
  ],

  [
    2,
    8,
    9,
    "lagoon",
    "Morning sketch walk",
    "West lawn",
    "Walk around the lagoon and draw with the art club. Pencils provided.",
    9,
  ],

  [
    2,
    11.5,
    13.5,
    "ksl",
    "Research & writing clinic",
    "1st floor",
    "Bring a draft to the library for help finding sources and organizing citations.",
    14,
  ],

  [
    2,
    12,
    14,
    "tink",
    "Student club showcase",
    "2nd floor · Ballroom",
    "Meet club leaders, catch a short performance and sign up for fall activities.",
    12,
  ],

  [
    2,
    13,
    14,
    "pbl",
    "Lunch with a founder",
    "1st floor · Atrium",
    "Hear how a student team launched a neighborhood business.",
    16,
  ],

  [
    2,
    14,
    15.5,
    "think",
    "3D printing workshop",
    "3rd floor · Prototyping",
    "Design and print a small object. Beginners are welcome.",
    19,
  ],

  [
    2,
    15,
    16,
    "ksl",
    "Study skills workshop",
    "2nd floor",
    "Practice active recall and plan a study schedule for midterms.",
    10,
  ],

  [2, 16, 17.5, "nord", "Robotics open lab", "Project lounge", "Build a small rover with the robotics team.", 18],
  [2, 17, 18, "veale", "Pickup basketball", "Court 2", "Join a casual five-on-five game. Teams form at the court.", 10],

  [
    2,
    18,
    19.5,
    "fribley",
    "Global flavors night",
    "Dining hall",
    "Try dishes selected by international student groups.",
    14,
  ],

  [
    2,
    19,
    21,
    "thwing",
    "Open mic night",
    "2nd floor · Ballroom",
    "Bring a song, a poem or just a friend. Performer signup starts at the door.",
    32,
  ],

  [
    3,
    9.5,
    11,
    "thwing",
    "Breakfast and books",
    "Atrium",
    "Trade a favorite paperback and get breakfast with the book club.",
    18,
  ],

  [3, 12, 14, "tink", "Internship pop-up", "Main lobby", "Get resume feedback from student mentors.", 25],
  [3, 15, 17, "lagoon", "Watercolor afternoon", "West lawn", "Sketch the lagoon in a guided outdoor session.", 22],
  [3, 16, 17, "tomlinson", "Graduate student meetup", "2nd floor", "Meet classmates over coffee between seminars.", 14],
  [3, 18, 20, "field", "Intramural soccer", "Main field", "Cheer on the teams in the opening match of the season.", 28],

  [
    3,
    20,
    22,
    "strosacker",
    "Student film night",
    "Auditorium",
    "Stay after the shorts for a conversation with the directors.",
    29,
  ],

  [4, 11, 12, "pbl", "Pitch practice", "1st floor · Atrium", "Try your one-minute pitch with supportive peers.", 11],
  [4, 12, 13.5, "leutner", "Community lunch", "Main hall", "Meet your neighbors over lunch.", 12],
  [4, 16, 18, "wade", "Plant swap", "Lounge", "Bring a cutting and leave with a new plant.", 25],

  [
    4,
    20,
    22,
    "tink",
    "Friday film screening",
    "2nd floor · Ballroom",
    "Relax with a movie and popcorn after the week.",
    36,
  ],

  [5, 9, 10, "onetoone", "Stretch and reset", "Studio", "Start the weekend with an easy mobility class.", 11],
  [5, 10, 11, "garden", "Garden sketchbook", "Entrance", "Bring a sketchbook and join a botanical drawing walk.", 12],
  [5, 13, 16, "field", "Spartan game day", "Stadium", "Join the student section for an afternoon of football.", 62],
  [5, 17, 19, "uptown", "Uptown food walk", "Euclid Avenue", "Meet by the shops for a self-guided tasting tour.", 24],

  [
    6,
    10,
    11,
    "lagoon",
    "Photography walk",
    "West lawn",
    "Practice framing and lighting with the photography club.",
    21,
  ],

  [6, 14, 16, "ksl", "Quiet study session", "3rd floor", "Set goals and work through two focus sessions together.", 10],
  [6, 15, 16, "art", "Gallery walk", "Atrium", "Explore the collection with other students.", 14],
  [6, 18, 20, "veale", "Badminton social", "Court 1", "Play a friendly doubles match. Rackets provided.", 18],
];

export const events: CampusEvent[] = schedule.map(([day, start, end, location, title, room, description, boost]) => ({
  day,
  start,
  end,
  location,
  title,
  room,
  description,
  boost,
  id: day + "-" + location + "-" + start,
}));

const eventsByPlace = new Map<string, CampusEvent[]>();
export const eventsById: ReadonlyMap<string, CampusEvent> = new Map(events.map((event) => [event.id, event]));

for (const event of events) {
  const local = eventsByPlace.get(event.location);
  if (local) local.push(event);
  else eventsByPlace.set(event.location, [event]);
}

const noEvents: readonly CampusEvent[] = [];

export function eventsAt(id: string): readonly CampusEvent[] {
  return eventsByPlace.get(id) ?? noEvents;
}

export function activeEvents(location: Place, day: number, time: number) {
  const local = eventsAt(location.id);
  if (!local.length) return noEvents;
  return local.filter((event) => event.day === day && time >= event.start && time < event.end);
}
