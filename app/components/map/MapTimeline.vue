<script setup lang="ts">
  import { Play, Pause, RefreshCcw } from "@lucide/vue";
  import { clock, now, today, firstHour, lastHour, timeStep, timePosition } from "~/lib/time";

  const { time, day, panel, expanded, forecast, selected, walk, editingWalk } = useCampus();

  const ticks = computed(() => [firstHour, 9, day.value === today ? now : 12, 15, 18, 21, lastHour]);
  const isNow = (hour: number) => day.value === today && hour === now;

  const playing = ref(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  watch([panel, expanded, selected, walk, editingWalk], stop);

  function stop() {
    clearInterval(timer);
    playing.value = false;
  }

  function play() {
    if (playing.value) {
      stop();
      return;
    }

    if (time.value >= lastHour) time.value = firstHour;

    playing.value = true;

    timer = setInterval(() => {
      time.value += timeStep;
      if (time.value >= lastHour) stop();
    }, 700);
  }

  function chooseTime(hour: number) {
    stop();
    time.value = hour;
  }

  defineExpose({ chooseTime });

  function resetTime() {
    chooseTime(now);
    day.value = today;
  }

  onBeforeUnmount(stop);
</script>

<template>
  <div class="time-bar raised">
    <button
      class="play"
      :aria-label="playing ? 'Pause timeline' : 'Play timeline'"
      :title="playing ? 'Pause timeline' : 'Play timeline'"
      @click="play"
    >
      <Pause
        v-if="playing"
        fill="currentColor"
      />

      <Play
        v-else
        fill="currentColor"
      />
    </button>

    <div class="time-value">
      <strong>{{ clock(time) }}</strong>
      <button
        v-if="time !== now || day !== today"
        class="reset-time"
        aria-label="Reset"
        title="Reset to demo time"
        @click="resetTime"
      >
        <RefreshCcw :size="11" />
        {{ forecast ? "Forecast" : "Reset" }}
      </button>
      <small v-else>Demo time</small>
    </div>

    <div class="timeline">
      <input
        v-model.number="time"
        type="range"
        aria-label="Campus time"
        :aria-valuetext="clock(time) + (forecast ? ' forecast' : isNow(time) ? ' now' : '')"
        :min="firstHour"
        :max="lastHour"
        :step="timeStep"
        :style="{ '--progress': timePosition(time) }"
        @input="stop"
      />

      <div>
        <button
          v-for="n in ticks"
          :key="n"
          :class="{ 'now-tick': isNow(n) }"
          :style="{ left: timePosition(n) }"
          :title="isNow(n) ? 'Now · ' + clock(n) : undefined"
          @click="chooseTime(n)"
        >
          {{ isNow(n) ? "Now" : clock(n, true) }}
        </button>
      </div>
    </div>
  </div>
</template>
