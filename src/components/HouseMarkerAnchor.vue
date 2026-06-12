<script setup lang="ts">
import { Vector3 } from 'three';
import {
  computed,
  inject,
  onBeforeUnmount,
  ref,
  useSlots,
  watch,
} from 'vue';
import type { ShallowRef } from 'vue';
import { HOUSE_SCREEN_KEY } from './houseScreenInjection';
import HouseMarkerCard from './HouseMarkerCard.vue';
import type { HouseScreenBindings } from './houseScreenInjection';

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

const props = withDefaults(
  defineProps<{
    markerId: string;
    name: string;
    localX: number;
    localY: number;
    localZ: number;
    type?: 'device' | 'speaker';
    clickable?: boolean;
    /** 对应卡片内具名插槽，如 speaker-card */
    cardSlot?: string;
    online?: boolean;
    imageUrl?: string | null;
    active: boolean;
  }>(),
  {
    type: 'device',
    clickable: undefined,
    online: true,
    imageUrl: null,
  },
);

const emit = defineEmits<{
  (e: 'toggle', markerId: string): void;
}>();

const slots = useSlots();
const screenRef = inject(HOUSE_SCREEN_KEY) as ShallowRef<HouseScreenBindings | null> | undefined;

const screenX = ref(0);
const screenY = ref(0);
const screenVisible = ref(false);

const worldScratch = new Vector3();

/** 与旧版 Label3d/CSS3D 一致：世界坐标点对应 40×40 标签盒子的中心，而非左上角 */
const LABEL_HALF = 20;

const wrapStyle = computed(() => ({
  left: `${screenX.value - LABEL_HALF}px`,
  top: `${screenY.value - LABEL_HALF}px`,
}));

const resolvedClickable = computed(
  () => props.clickable ?? props.type === 'speaker',
);

const markerFrame = computed<MarkerFrame>(() => ({
  id: props.markerId,
  name: props.name,
  type: props.type,
  clickable: resolvedClickable.value,
  slot: props.cardSlot,
  imageUrl: props.imageUrl ?? null,
  online: props.online,
  x: screenX.value,
  y: screenY.value,
  visible: screenVisible.value,
}));

const slotName = computed(() => props.cardSlot || 'card');
const hasTemplateSlot = computed(() => Boolean(slots[slotName.value]));
const hasDefaultCardSlot = computed(() => Boolean(slots.card));

function updateProjection() {
  const screen = screenRef?.value;
  if (!screen) {
    screenVisible.value = false;
    return;
  }
  const width = screen.sizes.width || 1;
  const height = screen.sizes.height || 1;
  const camera = screen.camera.instance;
  const root = screen.rootGroup;
  // 这里按业务口径：localX/localY/localZ 分别对应 three.js 的 x/z/y（历史原因）。
  // 修正：让外部调 localY 时，真实在“Y轴（垂直）”方向变化。
  worldScratch.set(props.localX, props.localZ, props.localY);
  root.localToWorld(worldScratch);
  const ndc = worldScratch.clone().project(camera);
  screenVisible.value = ndc.z >= -1 && ndc.z <= 1;
  screenX.value = (ndc.x * 0.5 + 0.5) * width;
  screenY.value = (-ndc.y * 0.5 + 0.5) * height;
}

let offTick: (() => void) | null = null;
let lastPointerActivationAt = 0;

function detachTick() {
  offTick?.();
  offTick = null;
}

function attachTick() {
  detachTick();
  const screen = screenRef?.value;
  if (!screen) return;
  const cb = () => updateProjection();
  screen.time.on('tick', cb);
  offTick = () => screen.time.off('tick', cb);
  updateProjection();
}

watch(
  () => screenRef?.value,
  (s) => {
    detachTick();
    if (s) attachTick();
  },
  { immediate: true },
);

onBeforeUnmount(() => detachTick());

function onClick() {
  if (Date.now() - lastPointerActivationAt < 300) return;
  if (!markerFrame.value.clickable) return;
  emit('toggle', props.markerId);
}

function onPointerActivate() {
  lastPointerActivationAt = Date.now();
  if (!markerFrame.value.clickable) return;
  emit('toggle', props.markerId);
}
</script>

<template>
  <div
    class="absolute h-10 w-10"
    :data-marker-id="markerFrame.id"
    :data-marker-name="markerFrame.name"
    :class="[
      !markerFrame.visible ? 'invisible opacity-0' : '',
      markerFrame.clickable ? 'cursor-pointer pointer-events-auto' : 'pointer-events-none',
    ]"
    :style="wrapStyle"
    @click.stop="onClick"
    @pointerdown.stop.prevent="onPointerActivate"
  >
    <div class="relative h-0 w-0">
      <div
        :data-marker-click-target="markerFrame.id"
        class="pointer-events-auto absolute left-1/2 top-1/2 h-3.5 w-3.5 animate-[house-pulse-outer_1.8s_ease-in-out_infinite_alternate] rounded-full border-2 border-[rgba(0,255,255,0.85)] shadow-[0_0_12px_rgba(0,255,255,0.35)] -translate-x-1/2 -translate-y-1/2"
        @click.stop="onClick"
        @pointerdown.stop.prevent="onPointerActivate"
      />
      <div
        class="pointer-events-auto absolute left-1/2 top-1/2 h-1.5 w-1.5 animate-[house-pulse-inner_1.2s_ease-in-out_infinite_alternate] rounded-full bg-[rgba(0,255,255,0.95)] shadow-[0_0_10px_rgba(0,255,255,0.6),0_0_20px_rgba(0,255,255,0.35)] -translate-x-1/2 -translate-y-1/2"
        @click.stop="onClick"
        @pointerdown.stop.prevent="onPointerActivate"
      />
      <div
        class="pointer-events-auto absolute left-1/2 top-0 z-[40] -translate-x-1/2 -translate-y-full max-w-60 min-w-[90px] truncate border border-[rgba(0,255,255,0.45)] rounded bg-[rgba(0,20,30,0.75)] px-2 py-1 text-xs text-[#9dfdff] leading-snug shadow-[0_0_10px_rgba(0,255,255,0.22)] whitespace-nowrap"
        @click.stop="onClick"
        @pointerdown.stop.prevent="onPointerActivate"
      >
        {{ markerFrame.name }}
      </div>
      <Transition name="house-marker-card" :duration="{ enter: 860, leave: 620 }">
        <HouseMarkerCard v-if="active && markerFrame.clickable" :marker="markerFrame">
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
      </Transition>
    </div>
  </div>
</template>
