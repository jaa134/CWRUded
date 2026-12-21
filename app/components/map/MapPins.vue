<script setup lang="ts">
  import { Volume2 } from "@lucide/vue";
  import { places, type Place } from "~/data/places";
  import { level, capacity } from "~/lib/occupancy";
  import { sounds } from "~/lib/insights";
  import type { MapPin } from "~/composables/useMapMarkers";
  import type { MapBounds } from "~/lib/map/markerLayout";

  const props = defineProps<{ pins: MapPin[]; noiseMode: boolean; selected?: Place }>();
  const emit = defineEmits<{ select: [place: Place] }>();
  const { forecast } = useCampus();

  function pinLabel(name: string, occupancy: number | null, tone: keyof typeof sounds) {
    if (occupancy === null) return `${name} · Closed`;

    const prefix = forecast.value ? "Forecast · " : "";
    const sound = props.noiseMode ? " · " + sounds[tone] + " noise" : "";
    return `${name} · ${prefix}${level(occupancy)} ${capacity(occupancy)}${sound}`;
  }

  function position(rect: MapBounds, origin?: MapBounds) {
    return {
      left: rect.left - (origin?.left ?? 0) + "px",
      top: rect.top - (origin?.top ?? 0) + "px",
      width: rect.right - rect.left + "px",
      height: rect.bottom - rect.top + "px",
    };
  }
</script>

<template>
  <div
    class="pin-measurements"
    aria-hidden="true"
    inert
  >
    <span
      v-for="p in places"
      :key="p.id"
      class="pin-type"
      :data-measure="p.id"
      :data-name="p.short"
    />
  </div>

  <button
    v-for="pin in pins"
    :key="pin.p.id"
    class="map-pin"
    :data-place="pin.p.id"
    :data-size="pin.variant"
    :class="[pin.tone, { focused: selected?.id === pin.p.id, forecast: forecast && pin.occupancy !== null }]"
    :style="position(pin.badge)"
    :aria-label="pinLabel(pin.p.name, pin.occupancy, pin.tone)"
    @click="emit('select', pin.p)"
  >
    <span class="pin-badge">
      <template v-if="noiseMode && pin.occupancy !== null">
        <Volume2
          v-if="pin.variant === 'icon'"
          :size="16"
        />

        <span
          v-else
          class="noise-badge"
        >
          {{ forecast ? "≈\u00a0" : "" }}{{ pin.tone === "Moderate" ? "Med" : sounds[pin.tone] }}
        </span>
      </template>

      <template v-else>
        <SpotIcon
          v-if="pin.variant === 'icon' || (pin.variant === 'full' && pin.occupancy !== null)"
          :place="pin.p"
          :size="16"
        />
        <span v-if="pin.variant !== 'icon'">{{ capacity(pin.occupancy, forecast) }}</span>
      </template>
    </span>

    <span
      v-if="pin.label"
      class="pin-name pin-type"
      :style="position(pin.label, pin.badge)"
    >
      {{ pin.p.short }}
    </span>
  </button>
</template>
