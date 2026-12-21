<script setup lang="ts">
  import {
    X,
    ArrowDown,
    ArrowUp,
    Check,
    CalendarPlus,
    MapPin,
    Clock3,
    ChevronRight,
    CalendarDays,
    Plus,
  } from "@lucide/vue";
  import {
    events,
    days,
    longDays,
    dayLabel,
    clock,
    place,
    places,
    level,
    capacity,
    isForecast,
    crowd,
    activities,
    amenities,
    hours,
    now,
    today,
    type Place,
  } from "../data/campus";
  import { breakdowns } from "../data/spaces";
  import { locations, walkingDirections, campusMap } from "../data/locations";
  import { photos } from "../data/photos";
  import { matchSpot, possibleEvents, conflict, type Preferences, type Slot } from "../lib/planning";
  const {
    time,
    day,
    panel,
    currentEvent,
    plan,
    settings,
    selected,
    space,
    showPlace,
    showEvent,
    toggleSlot,
    navigate,
    expanded,
  } = useCampus();
  const dialog = ref<HTMLDialogElement>();
  const matches = ref<HTMLElement>();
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
    quiet: "Find a quiet spot",
    break: "Plan a break",
    date: "Choose a day",
    filters: "Filter places",
    block: "Plan a visit",
    about: "About CWRUded",
    photo: selected.value ? place(selected.value).name : "Campus photo",
    event: "Event details",
  };
  const filter = reactive({ ...settings.value, extras: [...settings.value.extras] });
  const publicActivities = activities.filter((a) => a !== "Housing");
  const prefs = reactive<Preferences>({
    activity: panel.value === "quiet" ? "Study" : "Any",
    extras: [],
    start: time.value,
    duration: panel.value === "break" ? 45 : 30,
    day: day.value,
    from: "ksl",
    to: "nord",
    quiet: panel.value === "quiet",
  });
  const blockPlace = ref(selected.value || "ksl");
  const destination = computed(() => locations[selected.value ?? ""]);
  const photo = computed(() => photos[selected.value ?? ""]);
  const blockSpace = ref(selected.value ? space.value : undefined);
  watch(blockPlace, () => {
    blockSpace.value = undefined;
  });
  const blockTitle = ref("Study session");
  const visit = computed<Slot>(() => ({
    day: prefs.day,
    location: blockPlace.value,
    space: blockSpace.value,
    title: blockTitle.value.trim() || "Campus visit",
    id: ["slot", prefs.day, prefs.start, blockPlace.value, prefs.duration, blockSpace.value]
      .filter((x) => x !== undefined)
      .join("-"),
    start: prefs.start,
    end: prefs.start + prefs.duration / 60,
  }));
  const valid = computed(
    () => visit.value.start >= place(blockPlace.value).open && visit.value.end <= place(blockPlace.value).close,
  );
  const event = computed(() => events.find((e) => e.id === currentEvent.value)!);
  const slot = computed<Slot>(() => (panel.value === "event" ? { ...event.value, event: true } : visit.value));
  const collision = computed(() => plan.value.find((v) => conflict(v, slot.value)));
  const results = computed(() =>
    places
      .map((p) => matchSpot(p, prefs))
      .filter((x) => !!x)
      .sort((a, b) => (prefs.quiet ? a.peak - b.peak : b.minutes - a.minutes || a.peak - b.peak)),
  );
  const attending = computed(() => possibleEvents(prefs));
  const extras = computed(() => (panel.value === "filters" ? filter.extras : prefs.extras));
  function toggle(i: number) {
    const index = extras.value.indexOf(i);
    if (index >= 0) extras.value.splice(index, 1);
    else extras.value.push(i);
  }
  function close() {
    panel.value = undefined;
  }
  function locate(p: Place, d: number, h: number, area?: string) {
    day.value = d;
    time.value = h;
    showPlace(p, area);
  }
  function apply() {
    settings.value = { ...filter };
    expanded.value = true;
    close();
  }
  function add(s: Slot) {
    day.value = s.day;
    toggleSlot(s);
    navigate("My day");
  }
  function saved(id: string) {
    return plan.value.some((s) => s.id === id);
  }
  function visitId(r: (typeof results.value)[number]) {
    return ["visit", prefs.day, r.start, r.end, r.p.id, r.space].filter((x) => x !== undefined).join("-");
  }
  function planSpot(r: (typeof results.value)[number]) {
    if (saved(visitId(r))) {
      day.value = prefs.day;
      navigate("My day");
      return;
    }
    add({
      day: prefs.day,
      location: r.p.id,
      space: r.space,
      start: r.start,
      end: r.end,
      title: prefs.activity === "Study" ? "Study session" : prefs.quiet ? "Quiet time" : "Campus break",
      id: visitId(r),
    });
  }
  onMounted(() => dialog.value?.showModal());
  onBeforeUnmount(() => dialog.value?.close());
</script>
<template>
  <dialog
    ref="dialog"
    aria-labelledby="dialog-label"
    @scroll="trackScroll"
    @cancel.prevent="close"
    @click.self="close"
  >
    <div
      class="modal-body"
      :class="'dialog-' + panel"
    >
      <div class="modal-head">
        <h2 id="dialog-label">{{ titles[panel!] }}</h2>
        <button
          v-if="panel === 'quiet' || panel === 'break'"
          class="jump"
          :aria-label="viewingResults ? 'Edit preferences' : 'View matching places'"
          @click="jump"
        >
          <template v-if="viewingResults">Edit <ArrowUp :size="14" /></template>
          <template v-else
            >{{ results.length }} {{ results.length === 1 ? "match" : "matches" }} <ArrowDown :size="14"
          /></template>
        </button>
        <button
          class="icon-btn"
          aria-label="Close"
          @click="close"
        >
          <X :size="22" />
        </button>
      </div>
      <template v-if="panel === 'photo' && destination && selected">
        <img
          v-if="photo"
          class="full-photo"
          :src="'/spots/' + selected + '.webp'"
          :alt="photo.alt ?? 'Photo of ' + place(selected).name"
        />
        <div class="address-card">
          <div>
            <strong>{{ destination.address }}</strong>
            <span
              >{{ place(selected).area }}<template v-if="destination.code"> · {{ destination.code }}</template></span
            >
          </div>
        </div>
        <p v-if="destination.hint">{{ destination.hint }}</p>
        <div class="location-actions">
          <a
            :href="walkingDirections(selected)"
            target="_blank"
            rel="noopener noreferrer"
            ><MapPin :size="17" />Walking directions</a
          >
          <a
            v-if="destination.marker"
            :href="campusMap(destination.marker)"
            target="_blank"
            rel="noopener noreferrer"
            >CWRU map <ChevronRight :size="16"
          /></a>
        </div>
        <p
          v-if="photo"
          class="photo-credit"
        >
          Photo · {{ photo.credit }} ·
          <a
            :href="photo.source"
            target="_blank"
            rel="noopener noreferrer"
            >{{ photo.link }}</a
          >
          ·
          <a
            href="/photo-credits.txt"
            target="_blank"
            rel="noopener"
            >All credits</a
          >
        </p>
      </template>
      <template v-else-if="panel === 'about'">
        <p>
          <b>CWRUded</b> (pronounced “crowded”) is an independent demo for Case Western Reserve University. It uses a
          sample week, September 14–20, 2026, in Cleveland time.
        </p>
        <p>
          All events, hours, amenities and crowd estimates are fictional. Percentages show simulated occupancy. Quiet
          means under 40%, moderate is 40–69%, and busy is 70% or higher.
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
            >OpenStreetMap data</a
          >
          with approximate heights. Walking times are rough estimates. Saved places and plans stay in this browser.
        </p>
        <p>
          Floor readings cover selected spaces. The map shows each building overall.
          <a
            href="/photo-credits.txt"
            target="_blank"
            >Building images and credits</a
          >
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
            <CalendarDays :size="17" />{{ label }}, September {{ 14 + i
            }}<Check
              v-if="day === i"
              :size="18"
            />
          </button>
        </div>
      </template>
      <template v-else-if="panel === 'event'">
        <div class="event-summary">
          <img
            :src="'/spots/thumbs/' + event.location + '.webp'"
            alt=""
            class="event-img"
          />
          <div>
            <h2>{{ event.title }}</h2>
            <p>{{ dayLabel(event.day) }} · {{ clock(event.start) }} – {{ clock(event.end) }}</p>
          </div>
        </div>
        <p>{{ event.description }}</p>
        <div class="event-where"><MapPin :size="17" />{{ place(event.location).name }} · {{ event.room }}</div>
        <div class="expected">
          <span>Expected crowd at the start</span
          ><span
            class="occupancy"
            :class="level(crowd(place(event.location), event.day, event.start))"
            ><i class="dot" />{{
              capacity(crowd(place(event.location), event.day, event.start), isForecast(event.day, event.start))
            }}</span
          >
        </div>
        <button
          class="secondary"
          @click="locate(place(event.location), event.day, event.start)"
        >
          See on map at {{ clock(event.start) }} <ChevronRight :size="17" />
        </button>
      </template>
      <template v-else-if="panel === 'filters'">
        <div class="chips">
          <button
            :aria-pressed="filter.open"
            @click="filter.open = !filter.open"
          >
            Open now</button
          ><button
            :aria-pressed="filter.quiet"
            @click="filter.quiet = !filter.quiet"
          >
            Quiet only
          </button>
          <button
            :aria-pressed="filter.floors"
            @click="filter.floors = !filter.floors"
          >
            Floor details
          </button>
        </div>
      </template>
      <template v-else>
        <p v-if="panel === 'quiet'">Find spaces below 40% for your whole visit. Amenities are listed by building.</p>
        <p v-else-if="panel === 'break'">Allow at least 10 minutes at your stop plus time for both walks.</p>
        <template v-else>
          <label class="field"
            >Activity<input
              v-model="blockTitle"
              maxlength="60"
              placeholder="Campus visit"
          /></label>
          <label class="field"
            >Place<select v-model="blockPlace">
              <option
                v-for="p in places"
                :key="p.id"
                :value="p.id"
              >
                {{ p.name }}
              </option>
            </select></label
          >
          <label
            v-if="breakdowns[blockPlace]"
            class="field"
            >{{ breakdowns[blockPlace]!.type }}
            <select v-model="blockSpace">
              <option :value="undefined">Overall</option>
              <option
                v-for="room in breakdowns[blockPlace]!.spaces"
                :key="room.name"
                :value="room.name"
              >
                {{ room.name }} · {{ room.detail }}
              </option>
            </select>
          </label>
        </template>
        <div class="form-grid time-fields">
          <label class="field"
            >Day<select v-model.number="prefs.day">
              <option
                v-for="(d, i) in days"
                :key="d"
                :value="i"
              >
                {{ d }} {{ 14 + i }}
              </option>
            </select></label
          >
          <label class="field"
            >Start<select v-model.number="prefs.start">
              <option
                v-for="h in hours"
                :key="h"
                :value="h"
              >
                {{ clock(h) }}
              </option>
            </select></label
          >
          <label class="field"
            >Duration<select v-model.number="prefs.duration">
              <option
                v-for="m in [15, 30, 45, 60, 90, 120, 180]"
                :key="m"
                :value="m"
              >
                {{ m }} min
              </option>
            </select></label
          >
        </div>
        <div
          v-if="panel === 'break'"
          class="form-grid"
        >
          <label class="field"
            >From<select v-model="prefs.from">
              <option
                v-for="p in places"
                :key="p.id"
                :value="p.id"
              >
                {{ p.id === "ksl" ? "KSL" : p.short }}
              </option>
            </select></label
          >
          <label class="field"
            >Next stop<select v-model="prefs.to">
              <option
                v-for="p in places"
                :key="p.id"
                :value="p.id"
              >
                {{ p.id === "ksl" ? "KSL" : p.short }}
              </option>
            </select></label
          >
        </div>
        <div v-if="panel !== 'block'">
          <h3>Activity</h3>
          <div class="chips">
            <button
              v-for="a in ['Any', ...publicActivities] as const"
              :key="a"
              :aria-pressed="prefs.activity === a"
              @click="prefs.activity = a"
            >
              {{ a }}
            </button>
          </div>
        </div>
      </template>
      <template v-if="panel === 'quiet' || panel === 'break' || panel === 'filters'">
        <div>
          <h3>Amenities</h3>
          <div class="chips">
            <button
              v-for="(a, i) in amenities"
              :key="a"
              :aria-pressed="extras.includes(i)"
              @click="toggle(i)"
            >
              {{ a }}
            </button>
          </div>
        </div>
        <div
          v-if="panel === 'filters'"
          class="spot-actions"
        >
          <button
            class="secondary"
            @click="Object.assign(filter, initialFilters())"
          >
            Reset filters</button
          ><button
            class="primary"
            @click="apply"
          >
            Show places
          </button>
        </div>
        <template v-else>
          <div v-if="panel === 'break' && attending.length">
            <h3>Events that fit</h3>
            <button
              v-for="e in attending"
              :key="e.id"
              class="mini-event"
              @click="showEvent(e)"
            >
              {{ e.title }} · {{ clock(e.start) }}<ChevronRight :size="18" />
            </button>
          </div>
          <div
            ref="matches"
            class="match-list"
            aria-live="polite"
          >
            <h3>{{ results.length }} matching {{ results.length === 1 ? "place" : "places" }}</h3>
            <p v-if="!results.length">No matches. Try a different time, activity or fewer amenities.</p>
            <div
              v-for="r in results"
              :key="r.p.id"
              class="match"
            >
              <img
                :src="'/spots/thumbs/' + r.p.id + '.webp'"
                alt=""
                class="match-image"
              />
              <button
                class="match-name"
                @click="locate(r.p, prefs.day, prefs.start, r.space)"
              >
                <b>{{ r.p.name }}{{ r.space ? " · " + r.space : "" }}</b
                ><span
                  class="occupancy"
                  :class="level(r.peak)"
                  ><i class="dot" />{{ capacity(r.peak, isForecast(prefs.day, r.end)) }} peak ·
                  {{ r.minutes }} min</span
                >
                <small v-if="!prefs.quiet"
                  >Est. walk · {{ r.before }} min there, {{ r.after }} min to {{ place(prefs.to).short }}</small
                >
              </button>
              <button
                class="secondary"
                :aria-label="(saved(visitId(r)) ? 'View visit to ' : 'Plan visit to ') + r.p.name"
                @click="planSpot(r)"
              >
                <template v-if="saved(visitId(r))"><Check :size="16" />Planned</template
                ><template v-else><Plus :size="16" />Plan</template>
              </button>
            </div>
          </div>
        </template>
      </template>
      <template v-if="panel === 'block' || panel === 'event'">
        <p
          v-if="panel === 'block' && !valid"
          class="notice"
        >
          Outside opening hours. Choose a visit between {{ clock(place(blockPlace).open) }} and
          {{ clock(place(blockPlace).close) }}.
        </p>
        <p
          v-else-if="collision"
          class="notice"
        >
          <Clock3 :size="16" /> Overlaps with {{ collision.title }} at {{ clock(collision.start) }}.
        </p>
        <button
          class="primary"
          :disabled="panel === 'block' && !valid"
          @click="add(slot)"
        >
          <CalendarPlus :size="18" />{{ saved(slot.id) ? "Remove from My day" : "Add to My day" }}
        </button>
      </template>
    </div>
  </dialog>
</template>
