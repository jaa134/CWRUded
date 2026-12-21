<script setup lang="ts">
  import { ChartNoAxesColumn } from "@lucide/vue";
  import { place } from "~/data/places";
  import { clock, dayLabel } from "~/lib/time";

  const { day, time, saved, compared, navigate, localOnly } = useCampus();

  function compare() {
    compared.value = saved.value.slice(0, 3);
    navigate("Trends");
  }
</script>

<template>
  <div class="page-wrap saved-page">
    <div class="page-title">
      <div>
        <h1>Saved places</h1>
        <p>
          {{ dayLabel(day) }} · {{ clock(time) }}
          <span
            v-if="!localOnly"
            class="storage-hint"
          >
            · Saved in this browser
          </span>
        </p>
      </div>

      <button
        v-if="saved.length"
        class="primary"
        :aria-label="saved.length > 3 ? 'Compare first three' : 'Compare places'"
        @click="compare"
      >
        <ChartNoAxesColumn :size="18" />
        <span>Compare {{ saved.length > 3 ? "first three" : "places" }}</span>
        <span class="compact-copy">{{ saved.length > 3 ? "Compare 3" : "Compare" }}</span>
      </button>
    </div>

    <div
      v-if="!saved.length"
      class="empty card"
    >
      <CampusArt />
      <h2>Save your go-to spots</h2>
      <p>Bookmark a place to check its crowd level here and compare it with your other favorites.</p>
      <button
        class="primary"
        @click="navigate('Explore')"
      >
        Explore campus
      </button>
    </div>

    <div
      v-else
      class="card saved-list"
    >
      <PlaceRow
        v-for="id in saved"
        :key="id"
        :spot="place(id)"
      />
    </div>
  </div>
</template>
