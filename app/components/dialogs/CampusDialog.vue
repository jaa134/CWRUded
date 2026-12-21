<script setup lang="ts">
  import { X, ArrowUp, ArrowDown, Check, CalendarDays } from "@lucide/vue";
  import { now, today, clock, longDays } from "~/lib/time";
  import { place } from "~/data/places";
  import type { Panel } from "~/composables/useCampus";

  const { panel } = defineProps<{ panel: Panel }>();
  const { day, time, currentEvent, selected, panel: activePanel } = useCampus();

  const finder = useTemplateRef("finder");
  const count = computed(() => finder.value?.count ?? 0);
  const matches = computed(() => finder.value?.matches);

  const dialog = ref<HTMLDialogElement>();
  const viewingResults = ref(false);

  function trackScroll() {
    const el = dialog.value;
    if (!el || !matches.value) return;

    const offset = matches.value.getBoundingClientRect().top - el.getBoundingClientRect().top;
    viewingResults.value = el.scrollTop > 0 && (offset <= 110 || el.scrollTop + el.clientHeight >= el.scrollHeight - 1);
  }

  function jump() {
    if (viewingResults.value) dialog.value?.scrollTo({ top: 0 });
    else matches.value?.scrollIntoView({ block: "start" });
  }

  const titles = {
    layers: "Map layers",
    week: "Weekly heatmap",
    quiet: "Find a quiet spot",
    break: "Plan a break",
    date: "Choose a day",
    filters: "Filter places",
    visit: "Plan a visit",
    about: "About CWRUded",
    photo: selected.value ? place(selected.value).name : "Campus photo",
    event: "Event details",
  };

  function close() {
    activePanel.value = undefined;
  }

  onMounted(() => dialog.value?.showModal());
  onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="dialog-label"
    :class="{ 'tool-dialog': panel === 'week' || panel === 'layers', 'weekly-dialog': panel === 'week' }"
    @scroll="trackScroll"
    @cancel.prevent="close"
    @click.self="close"
  >
    <div
      class="modal-body"
      :class="'dialog-' + panel"
    >
      <div class="modal-head">
        <h2 id="dialog-label">{{ titles[panel] }}</h2>
        <button
          v-if="panel === 'quiet' || panel === 'break'"
          class="jump"
          :aria-label="viewingResults ? 'Edit preferences' : 'View matching places'"
          @click="jump"
        >
          <template v-if="viewingResults">
            Edit
            <ArrowUp :size="14" />
          </template>

          <template v-else>
            {{ count }} {{ count === 1 ? "match" : "matches" }}
            <ArrowDown :size="14" />
          </template>
        </button>

        <button
          class="icon-btn"
          aria-label="Close"
          @click="close"
        >
          <X :size="22" />
        </button>
      </div>

      <PlacePhoto
        v-if="panel === 'photo' && selected"
        :selected="selected"
      />

      <template v-else-if="panel === 'about'">
        <p>
          <b>CWRUded</b>
          (pronounced “crowded”) is an independent demo for Case Western Reserve University. It uses a sample week,
          September 14–20, 2026, in Cleveland time.
        </p>

        <p>
          All events, access hours, amenities, noise and crowd estimates are fictional. Percentages show simulated
          occupancy. Quiet means under 40%, moderate is 40–69%, and busy is 70% or higher.
        </p>

        <p>
          Now is fixed at Wednesday, September 16 at {{ clock(now) }}. The ≈ symbol and dashed charts mark forecasts
          after that time.
        </p>

        <p>
          The map uses
          <a
            href="/attribution.txt"
            target="_blank"
          >
            OpenStreetMap data
          </a>
          with approximate heights. Routes illustrate possible paths between approximate entrances. Times are estimates.
          Check posted signs for access and stairs. Saved places and plans stay in this browser.
        </p>

        <p>
          Floor readings cover selected spaces. The map shows each building overall.
          <a
            href="/photo-credits.txt"
            target="_blank"
          >
            Building images and credits
          </a>
        </p>

        <button
          class="primary"
          @click="
            day = today;
            time = now;
            close();
          "
        >
          Reset demo day and time
        </button>
      </template>

      <template v-else-if="panel === 'date'">
        <p>September 2026 · Demo week</p>
        <div>
          <button
            v-for="(label, i) in longDays"
            :key="label"
            class="day-choice"
            :aria-pressed="day === i"
            @click="
              day = i;
              close();
            "
          >
            <CalendarDays :size="17" />
            {{ label }}, September {{ 14 + i }}
            <Check
              v-if="day === i"
              :size="18"
            />
          </button>
        </div>
      </template>

      <EventDetails
        v-else-if="panel === 'event' && currentEvent"
        :event="currentEvent"
      />
      <WeeklyHeatmap v-else-if="panel === 'week'" />
      <MapLayers v-else-if="panel === 'layers'" />
      <PlaceFilters v-else-if="panel === 'filters'" />
      <VisitForm v-else-if="panel === 'visit'" />
      <SpotFinder
        v-else-if="panel === 'quiet' || panel === 'break'"
        ref="finder"
        :quiet="panel === 'quiet'"
      />
    </div>
  </dialog>
</template>
