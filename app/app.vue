<script setup lang="ts">
  import {
    Map as MapIcon,
    ChartNoAxesColumn,
    CalendarDays,
    Bookmark,
    CalendarCheck,
    ChevronDown,
    Info,
    Moon,
    Sun,
  } from "@lucide/vue";
  import { today, dayLabel, place } from "./data/campus";
  import type { Page } from "./composables/useCampus";
  const { page, navigate, panel, day, init, localOnly, selected, settings, expanded } = useCampus();
  const { dark, label: appearanceLabel, toggle } = useAppearance();
  const nav = [
    ["Explore", MapIcon],
    ["Trends", ChartNoAxesColumn],
    ["Events", CalendarDays],
    ["Saved", Bookmark],
    ["My day", CalendarCheck],
  ] as const;
  function go(label: Page) {
    if (page.value === label && label === "Explore") settings.value = initialFilters();
    navigate(label);
  }
  function keydown(e: KeyboardEvent) {
    if (e.key === "Escape" && !panel.value) {
      if (selected.value) selected.value = undefined;
      else if (expanded.value) expanded.value = false;
    }
  }
  // Firefox can leave a tabbed-to row partly outside its scroll pane.
  function revealFocus({ target }: FocusEvent) {
    if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
    if (!target.closest(".drawer, .content, dialog")) return;
    const control = target.closest(".search, .sort") ?? target;
    control.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  onMounted(() => {
    init();
    const shortcut = new URLSearchParams(window.location.search).get("view");
    if (shortcut === "quiet") panel.value = "quiet";
    if (shortcut === "trends") go("Trends");
    if (shortcut === "events") go("Events");
    window.addEventListener("keydown", keydown);
  });
  onBeforeUnmount(() => window.removeEventListener("keydown", keydown));
</script>
<template>
  <div
    class="app-frame"
    @focusin="revealFocus"
  >
    <header class="masthead">
      <button
        class="brand"
        aria-label="CWRUded home"
        @click="go('Explore')"
      >
        <img
          src="/mark.svg"
          width="35"
          height="35"
          alt=""
        /><span>CWRU<span>ded</span></span>
      </button>
      <nav aria-label="Main">
        <button
          v-for="[label, icon] of nav"
          :key="label"
          :aria-current="page === label ? 'page' : undefined"
          @click="go(label)"
        >
          <component
            :is="icon"
            :size="20"
          />{{ label }}
        </button>
      </nav>
      <div class="header-actions">
        <button
          class="demo"
          aria-label="About demo data"
          @click="panel = 'about'"
        >
          <Info :size="15" /><span>Demo<span class="long"> data</span></span>
        </button>
        <button
          class="date-button"
          :class="{ accent: day !== today }"
          @click="panel = 'date'"
        >
          <CalendarDays :size="17" />{{ dayLabel(day) }}<ChevronDown :size="15" />
        </button>
        <button
          class="mode-switch icon-btn"
          :aria-label="appearanceLabel"
          :title="appearanceLabel"
          @click="toggle"
        >
          <Sun
            v-if="dark"
            :size="19"
            aria-hidden="true"
          /><Moon
            v-else
            :size="19"
            aria-hidden="true"
          />
        </button>
      </div>
    </header>
    <main
      v-if="page === 'Explore'"
      class="explorer"
    >
      <ExploreView :current="selected ? place(selected) : undefined" />
    </main>
    <main
      v-else
      :key="page"
      class="content"
    >
      <TrendsView v-if="page === 'Trends'" />
      <EventsView v-else-if="page === 'Events'" />
      <PlanView v-else />
    </main>
    <div
      v-if="localOnly"
      class="storage-note"
    >
      Storage unavailable. Changes last until you reload.
    </div>
    <ActionDialog
      v-if="panel"
      :key="panel"
    />
  </div>
</template>
