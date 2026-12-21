import { today, now, isForecast } from "../lib/time";
import type { Place } from "../data/places";
import type { CampusEvent } from "../data/events";
import { byTime, type Slot } from "../lib/schedule";
import type { Walk } from "../lib/walking";
import type { Layer } from "../data/layers";
import { initialFilters } from "../lib/directory";

export type Page = "Explore" | "Trends" | "Events" | "Saved" | "My day";
export type Panel = "layers" | "week" | "quiet" | "break" | "about" | "date" | "event" | "visit" | "filters" | "photo";

export function useCampus() {
  const page = useState<Page>("page", () => "Explore");
  const panel = useState<Panel | undefined>("panel");
  const currentEvent = useState<CampusEvent | undefined>("event");

  const day = useState("day", () => today);
  const time = useState("time", () => now);
  const forecast = computed(() => isForecast(day.value, time.value));

  const selected = useState<string | undefined>("selected");
  const space = useState<string | undefined>("space");
  const expanded = useState("expanded", () => false);
  const settings = useState("settings", initialFilters);
  const is3d = useState("is3d", () => true);

  const layers = useState<Layer[]>("layers", () => []);
  const soundMap = useState("sound-map", () => false);

  const walk = useState<Walk | undefined>("walk");
  const editingWalk = useState("editing-walk", () => false);

  const saved = useState<string[]>("saved", () => []);
  const plan = useState<Slot[]>("plan", () => []);
  const compared = useState<string[]>("compared", () => ["ksl", "tink", "thwing"]);
  const localOnly = useState("local-only", () => false);

  function toggleSaved(id: string) {
    saved.value = saved.value.includes(id) ? saved.value.filter((k) => k !== id) : [...saved.value, id];
  }

  function navigate(p: Page) {
    walk.value = undefined;
    page.value = p;
    panel.value = undefined;
    currentEvent.value = undefined;
    expanded.value = false;
    selected.value = undefined;
    space.value = undefined;
  }

  function startWalk(
    to = selected.value ?? "nord",
    from = to === "ksl" ? "tink" : "ksl",
    area = to === selected.value ? space.value : undefined,
  ) {
    walk.value = { from, to, mode: "fastest", area };
    editingWalk.value = false;
    panel.value = undefined;
  }

  function showPlace(p: Place, area?: string) {
    navigate("Explore");
    selected.value = p.id;
    space.value = area;
  }

  function showEvent(e: CampusEvent) {
    currentEvent.value = e;
    panel.value = "event";
  }

  function toggleSlot(slot: Slot) {
    if (plan.value.some((s) => s.id === slot.id)) plan.value = plan.value.filter((s) => s.id !== slot.id);
    else plan.value = [...plan.value, slot].sort(byTime);
  }

  return {
    page,
    panel,
    currentEvent,

    day,
    time,
    forecast,

    selected,
    space,
    expanded,
    settings,

    is3d,
    layers,
    soundMap,

    walk,
    editingWalk,
    startWalk,

    saved,
    plan,
    compared,
    localOnly,

    toggleSaved,
    navigate,
    showPlace,
    showEvent,
    toggleSlot,
  };
}
