import { today, now, isForecast, place, events, type CampusEvent, type Place } from "../data/campus";
import type { Slot } from "../lib/planning";
export type Page = "Explore" | "Trends" | "Events" | "Saved" | "My day";
export type Panel = "quiet" | "break" | "about" | "date" | "event" | "block" | "filters" | "photo";
export function initialFilters() {
  return {
    search: "",
    activity: "All",
    order: "Recommended",
    open: false,
    quiet: false,
    floors: false,
    extras: [] as number[],
  };
}

export function useCampus() {
  const page = useState<Page>("page", () => "Explore");
  const panel = useState<Panel | undefined>("panel");
  const day = useState("day", () => today);
  const time = useState("time", () => now);
  const forecast = computed(() => isForecast(day.value, time.value));
  const selected = useState<string | undefined>("selected");
  const space = useState<string | undefined>("space");
  const currentEvent = useState<string | undefined>("event");
  const saved = useState<string[]>("saved", () => []);
  const plan = useState<Slot[]>("plan", () => []);
  const compared = useState<string[]>("compared", () => ["ksl", "tink", "thwing"]);
  const expanded = useState("expanded", () => false);
  const settings = useState("settings", initialFilters);
  const three = useState("three", () => true);
  const localOnly = useState("local-only", () => false);
  function toggleSaved(id: string) {
    saved.value = saved.value.includes(id) ? saved.value.filter((k) => k !== id) : [...saved.value, id];
  }
  function navigate(p: Page) {
    page.value = p;
    panel.value = undefined;
    expanded.value = false;
    selected.value = undefined;
    space.value = undefined;
  }
  function showPlace(p: Place, area?: string) {
    navigate("Explore");
    selected.value = p.id;
    space.value = area;
  }
  function showEvent(e: CampusEvent) {
    currentEvent.value = e.id;
    panel.value = "event";
  }
  function toggleSlot(slot: Slot) {
    if (plan.value.some((s) => s.id === slot.id)) plan.value = plan.value.filter((s) => s.id !== slot.id);
    else plan.value = [...plan.value, slot].sort((a, b) => a.day - b.day || a.start - b.start);
  }
  function init() {
    try {
      const data = JSON.parse(localStorage.getItem("cwruded-v1") || "{}");
      if (Array.isArray(data.saved)) saved.value = data.saved.filter((id: string) => place(id));
      if (Array.isArray(data.plan))
        plan.value = data.plan.filter(
          (s: Slot) =>
            s &&
            place(s.location) &&
            Number.isFinite(s.start) &&
            Number.isFinite(s.end) &&
            (!s.event || events.some((e) => e.id === s.id)),
        );
    } catch {
      localOnly.value = true;
    }
    watch(
      [saved, plan],
      () => {
        try {
          localStorage.setItem("cwruded-v1", JSON.stringify({ saved: saved.value, plan: plan.value }));
        } catch {
          localOnly.value = true;
        }
      },
      { deep: true },
    );
  }
  return {
    day,
    time,
    forecast,
    page,
    panel,
    selected,
    space,
    currentEvent,
    saved,
    plan,
    compared,
    expanded,
    settings,
    three,
    localOnly,
    toggleSaved,
    navigate,
    showPlace,
    showEvent,
    toggleSlot,
    init,
  };
}
