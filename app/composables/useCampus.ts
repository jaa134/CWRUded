import { today, now, isForecast, place, type CampusEvent, type Place } from "../data/campus";
import { byTime, restorePlan, type Slot } from "../lib/planning";
export type Page = "Explore" | "Trends" | "Events" | "Saved" | "My day";
type Panel = "quiet" | "break" | "about" | "date" | "event" | "block" | "filters" | "photo";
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
    else plan.value = [...plan.value, slot].sort(byTime);
  }
  function init() {
    try {
      const data = JSON.parse(localStorage.getItem("cwruded-v1") || "{}");
      if (Array.isArray(data?.saved)) saved.value = [...new Set<string>(data.saved.filter((id: string) => place(id)))];
      plan.value = restorePlan(data?.plan);
    } catch (error) {
      localOnly.value = !(error instanceof SyntaxError);
    }
    watch([saved, plan], () => {
      try {
        localStorage.setItem("cwruded-v1", JSON.stringify({ saved: saved.value, plan: plan.value }));
        localOnly.value = false;
      } catch {
        localOnly.value = true;
      }
    });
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
