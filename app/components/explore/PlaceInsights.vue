<script setup lang="ts">
  import { TrendingDown, TrendingUp, Minus, Volume1, Volume2, VolumeX, Clock3 } from "@lucide/vue";
  import { now, today } from "~/lib/time";
  import type { Place } from "~/data/places";
  import { insights } from "~/lib/insights";
  import { accessNotice } from "~/lib/access";
  import { capacity, level } from "~/lib/occupancy";

  const { spot } = defineProps<{ spot: Place }>();
  const { time, day, forecast, space } = useCampus();

  const info = computed(() => insights(spot, day.value, time.value, space.value));
  const notice = computed(() => accessNotice(spot, day.value, time.value));

  const label = computed(() =>
    forecast.value ? "Forecast" : day.value === today && time.value === now ? "Current" : "Selected",
  );

  function trend(change: number | null) {
    if (change === null) return "Just opened";
    if (!change) return "Steady";
    return (change > 0 ? "+" : "−") + Math.abs(change) + (Math.abs(change) === 1 ? " pt" : " pts");
  }
</script>

<template>
  <div class="place-insights">
    <p
      v-if="notice"
      class="access-note"
      :class="{ warning: info.value !== null }"
    >
      <Clock3 :size="15" />
      {{ notice }}
    </p>

    <template v-if="info.value !== null">
      <strong
        v-if="space"
        class="selected-space"
      >
        {{ space }}
      </strong>

      <div class="signal-pair">
        <div>
          <small>Noise level</small>
          <strong>
            <component
              :is="info.sound === 'Low' ? VolumeX : info.sound === 'Medium' ? Volume1 : Volume2"
              :size="17"
            />
            {{ info.sound }}
          </strong>
        </div>

        <div>
          <small>Last 30 min</small>
          <strong>
            <component
              :is="!info.change ? Minus : info.change > 0 ? TrendingUp : TrendingDown"
              :size="17"
            />
            {{ trend(info.change) }}
          </strong>
        </div>
      </div>

      <div
        class="usual"
        :class="level(info.value)"
      >
        <div>
          <b>{{ label }}</b>
          <i><span :style="{ width: info.value + '%' }" /></i>
          <strong>{{ capacity(info.value, forecast) }}</strong>
        </div>

        <div>
          <b>Typical</b>
          <i><span :style="{ width: info.baseline + '%' }" /></i>
          <strong>{{ capacity(info.baseline) }}</strong>
        </div>

        <small v-if="info.difference">
          {{ Math.abs(info.difference) }} percentage {{ Math.abs(info.difference) === 1 ? "point" : "points" }}
          {{ info.difference > 0 ? "above" : "below" }} typical
        </small>
        <small v-else>Typical crowd for this time</small>
      </div>
    </template>
  </div>
</template>
