<script setup lang="ts">
import { computed, useSlots } from 'vue';
import HouseMarkerCard from './HouseMarkerCard.vue';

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
  marker: MarkerFrame;
  active: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle', markerId: string): void;
}>();

const slots = useSlots();
const slotName = computed(() => props.marker.slot || 'card');
const hasTemplateSlot = computed(() => Boolean(slots[slotName.value]));
const hasDefaultCardSlot = computed(() => Boolean(slots.card));

function onClick() {
  if (!props.marker.clickable) return;
  emit('toggle', props.marker.id);
}
</script>

<template>
  <div
    class="absolute h-0 w-0"
    :class="[
      !props.marker.visible ? 'invisible opacity-0' : '',
      props.marker.clickable ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none',
    ]"
    @click.stop="onClick"
  >
  <div class="relative h-0 w-0">
    <div
      class="absolute left-0 top-0 h-3.5 w-3.5 animate-[house-pulse-outer_1.8s_ease-in-out_infinite_alternate] rounded-full border-2 border-[rgba(0,255,255,0.85)] shadow-[0_0_12px_rgba(0,255,255,0.35)] -translate-x-1/2 -translate-y-1/2"
    />
    <div
      class="absolute left-0 top-0 h-1.5 w-1.5 animate-[house-pulse-inner_1.2s_ease-in-out_infinite_alternate] rounded-full bg-[rgba(0,255,255,0.95)] shadow-[0_0_10px_rgba(0,255,255,0.6),0_0_20px_rgba(0,255,255,0.35)] -translate-x-1/2 -translate-y-1/2"
    />
    <div
      class="pointer-events-none absolute left-0 top-[-6px] -translate-x-1/2 -translate-y-full max-w-60 min-w-[90px] truncate border border-[rgba(0,255,255,0.45)] rounded bg-[rgba(0,20,30,0.75)] px-2 py-1 text-xs text-[#9dfdff] leading-snug shadow-[0_0_10px_rgba(0,255,255,0.22)] whitespace-nowrap"
    >
      {{ props.marker.name }}
    </div>
    <HouseMarkerCard v-if="props.active && props.marker.clickable" :marker="props.marker">
      <template #default="{ marker: m }">
        <slot
          v-if="hasTemplateSlot"
          :name="slotName"
          :marker="m"
        />
        <slot
          v-else-if="hasDefaultCardSlot"
          name="card"
          :marker="m"
        />
        <template v-else>
          <div
            class="flex min-h-0 flex-[0_0_50%] flex-col items-center justify-center gap-1 border-b border-[rgba(0,255,255,0.25)] px-2 py-1.5"
          >
            <span class="text-[13px] font-bold text-[#00ffff] [text-shadow:0_0_8px_rgba(0,255,255,0.5)]">
              {{ m.name }}
            </span>
            <span
              class="text-[10px] text-[#00ff88]"
              :class="!m.online ? '!text-[#999]' : ''"
            >
              {{ m.online ? '在线' : '离线' }}
            </span>
          </div>
          <div
            class="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(0,0,0,0.3)]"
          >
            <img
              v-if="m.imageUrl"
              :src="m.imageUrl"
              alt=""
              class="block h-auto max-h-full w-auto max-w-full object-contain"
            />
            <div
              v-else
              class="text-sm tracking-wide text-[rgba(157,253,255,0.9)] [text-shadow:0_0_8px_rgba(0,255,255,0.35)]"
            >
              实时图像暂不可用
            </div>
          </div>
        </template>
      </template>
    </HouseMarkerCard>
  </div>

    
  </div>
</template>
