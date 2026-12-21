<script setup lang="ts">
  import { place, places } from "~/data/places";
  import { breakdowns } from "~/data/spaces";
  import { clock } from "~/lib/time";
  import { visitId } from "~/lib/schedule";

  const { day, time, selected, space } = useCampus();

  const prefs = reactive({ day: day.value, start: time.value, duration: 30 });
  const location = ref(selected.value ?? "ksl");
  const area = ref(selected.value ? space.value : undefined);
  const title = ref("Study session");

  const listing = computed(() => breakdowns[location.value]);
  const venue = computed(() => place(location.value));

  watch(location, () => {
    area.value = undefined;
  });

  const visit = computed(() => {
    const entry = {
      day: prefs.day,
      location: location.value,
      space: area.value,
      title: title.value.trim() || "Campus visit",
      start: prefs.start,
      end: prefs.start + prefs.duration / 60,
    };

    return { ...entry, id: visitId(entry) };
  });

  const valid = computed(() => visit.value.start >= venue.value.open && visit.value.end <= venue.value.close);
</script>

<template>
  <label class="field">
    Activity
    <input
      v-model="title"
      maxlength="60"
      placeholder="Campus visit"
    />
  </label>

  <label class="field">
    Place
    <select v-model="location">
      <option
        v-for="p in places"
        :key="p.id"
        :value="p.id"
      >
        {{ p.name }}
      </option>
    </select>
  </label>

  <label
    v-if="listing"
    class="field"
  >
    {{ listing.type }}
    <select v-model="area">
      <option :value="undefined">Overall</option>
      <option
        v-for="room in listing.spaces"
        :key="room.name"
        :value="room.name"
      >
        {{ room.name }} · {{ room.detail }}
      </option>
    </select>
  </label>

  <VisitTimeFields
    v-model:day="prefs.day"
    v-model:start="prefs.start"
    v-model:duration="prefs.duration"
  />

  <p
    v-if="!valid"
    class="notice"
  >
    Outside opening hours. Choose a visit between {{ clock(venue.open) }} and {{ clock(venue.close) }}.
  </p>

  <ScheduleAction
    :entry="visit"
    :disabled="!valid"
  />
</template>
