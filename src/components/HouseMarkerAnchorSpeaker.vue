<script setup lang="ts">
import { useSlots } from 'vue';
import HouseMarkerAnchor from './HouseMarkerAnchor.vue';

withDefaults(
  defineProps<{
    markerId: string;
    name: string;
    localX: number;
    localY: number;
    localZ: number;
    imageUrl?: string;
    active: boolean;
    online?: boolean;
  }>(),
  {
    online: true,
  },
);

const emit = defineEmits<{
  (e: 'toggle', markerId: string): void;
}>();

const slots = useSlots();
</script>

<template>
  <HouseMarkerAnchor
    :marker-id="markerId"
    :name="name"
    :local-x="localX"
    :local-y="localY"
    :local-z="localZ"
    type="speaker"
    card-slot="speaker-card"
    :image-url="imageUrl"
    :online="online"
    :active="active"
    @toggle="emit('toggle', $event)"
  >
    <template v-if="slots.card" #card="{ marker: current }">
      <slot name="card" :marker="current" />
    </template>
    <template v-if="slots['speaker-card']" #speaker-card="{ marker: current }">
      <slot name="speaker-card" :marker="current" />
    </template>
  </HouseMarkerAnchor>
</template>
