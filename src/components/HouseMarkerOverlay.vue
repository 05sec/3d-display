<script setup lang="ts">
import { ref, watch, useSlots } from 'vue';
import HouseMarkerAnchor from './HouseMarkerAnchor.vue';

type MarkerFrame = {
  id: string;
  name: string;
  type: 'device' | 'speaker';
  clickable: boolean;
  imageUrl: string | null;
  online: boolean;
  slot?: string;
  x: number;
  y: number;
  visible: boolean;
};

const props = defineProps<{
  markers: MarkerFrame[];
  activeMarkerId: string | null;
}>();

const emit = defineEmits<{
  (e: 'toggle-marker', markerId: string): void;
}>();
const slots = useSlots();

const localActiveMarkerId = ref<string | null>(props.activeMarkerId);

watch(
  () => props.activeMarkerId,
  (nextId) => {
    localActiveMarkerId.value = nextId;
  },
);

function onToggleMarker(markerId: string) {
  localActiveMarkerId.value = localActiveMarkerId.value === markerId ? null : markerId;
  emit('toggle-marker', markerId);
}

/** 与旧版 Label3d/CSS3D 一致：世界坐标点对应 40×40 标签盒子的中心，而非左上角 */
const LABEL_HALF = 20;

function markerWrapStyle(marker: MarkerFrame) {
  return {
    left: `${marker.x - LABEL_HALF}px`,
    top: `${marker.y - LABEL_HALF}px`,
  };
}
</script>

<template>
  <div class="pointer-events-none absolute inset-0 z-30">
    <HouseMarkerAnchor
      v-for="marker in props.markers"
      :key="marker.id"
      :marker="marker"
      :active="localActiveMarkerId === marker.id"
      :style="markerWrapStyle(marker)"
      @toggle="onToggleMarker"
    >
      <template v-if="slots.card" #card="{ marker: current }">
        <slot name="card" :marker="current" />
      </template>
      <template
        v-if="marker.slot && slots[marker.slot]"
        #[marker.slot]="{ marker: current }"
      >
        <slot :name="marker.slot" :marker="current" />
      </template>
    </HouseMarkerAnchor>
  </div>
</template>
