<script setup lang="ts">
  import { hourAtPointer, hourForKey, type HeatRow } from "~/lib/heatmap";
  import { dayLabel, firstHour, lastHour, timeStep } from "~/lib/time";

  const { row, active, hour } = defineProps<{ row: HeatRow; active: boolean; hour: number }>();
  const emit = defineEmits<{ select: [hour: number] }>();

  const column = computed(() => Math.round((hour - firstHour) / timeStep));
  const reading = computed(() => row.cells[column.value]!);

  function move(event: KeyboardEvent) {
    const next = hourForKey(event.key, hour);
    if (next === undefined) return;

    event.preventDefault();
    emit("select", next);
  }

  function pick(event: MouseEvent) {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();

    emit("select", hourAtPointer(event.clientX - box.left, box.width));
  }

  function begin(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    const track = event.currentTarget as HTMLElement;

    // A horizontal drag belongs to this day, even if a finger leaves the row.
    track.setPointerCapture(event.pointerId);
    if (event.pointerType === "mouse") pick(event);
  }

  function drag(event: PointerEvent) {
    const track = event.currentTarget as HTMLElement;
    if (event.isPrimary && event.buttons === 1 && track.hasPointerCapture(event.pointerId)) pick(event);
  }
</script>

<template>
  <div
    class="heat-row"
    :class="{ chosen: active }"
  >
    <span>{{ row.name }}</span>

    <div
      class="heat-track"
      role="slider"
      tabindex="0"
      :aria-label="dayLabel(row.index) + ' occupancy'"
      :aria-valuemin="firstHour"
      :aria-valuemax="lastHour"
      :aria-valuenow="hour"
      :aria-valuetext="reading.label"
      @keydown="move"
      @keydown.enter.prevent="emit('select', hour)"
      @keydown.space.prevent="emit('select', hour)"
      @pointerdown="begin"
      @pointermove="drag"
      @click="pick"
    >
      <i
        v-for="cell in row.cells"
        :key="cell.hour"
        :title="cell.label"
        :class="[cell.status, { future: cell.future, now: cell.current, active: active && hour === cell.hour }]"
        :style="{ '--strength': cell.strength }"
      />
    </div>
  </div>
</template>
