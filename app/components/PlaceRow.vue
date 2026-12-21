<script setup lang="ts">
  import { Bookmark } from "@lucide/vue";
  import { type Place, level, capacity, crowd } from "../data/campus";
  const props = defineProps<{ spot: Place }>();
  const { day, time, forecast, showPlace, saved, toggleSaved } = useCampus();
  const n = computed(() => crowd(props.spot, day.value, time.value));
</script>
<template>
  <div
    class="place-row"
    :class="level(n)"
  >
    <button
      class="place-main"
      @click="showPlace(spot)"
    >
      <img
        :src="'/spots/thumbs/' + spot.id + '.webp'"
        loading="lazy"
        decoding="async"
        width="74"
        height="66"
        alt=""
      />
      <span class="row-body"
        ><strong>{{ spot.name }}</strong>
        <span class="row-type"
          ><SpotIcon
            :place="spot"
            :size="14"
          />{{ spot.activities[0] }}<span>·</span>{{ spot.area }}</span
        >
        <span class="occupancy"
          ><span
            v-if="n !== null"
            class="meter"
            aria-hidden="true"
            ><i :style="{ width: n + '%' }" /></span
          ><b>{{ level(n) }}</b> <span v-if="n !== null">{{ capacity(n, forecast) }}</span></span
        >
      </span>
    </button>
    <button
      class="save-button icon-btn"
      :aria-label="(saved.includes(spot.id) ? 'Unsave ' : 'Save ') + spot.name"
      :aria-pressed="saved.includes(spot.id)"
      @click="toggleSaved(spot.id)"
    >
      <Bookmark
        :size="19"
        :fill="saved.includes(spot.id) ? 'currentColor' : 'none'"
      />
    </button>
  </div>
</template>
