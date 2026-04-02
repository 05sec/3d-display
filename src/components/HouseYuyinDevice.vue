<script setup lang="ts">
import { computed, ref, useSlots, watch } from 'vue';
import { getLatestPhotoImages } from '@/api/statistic';
import {
  HOUSE_SPEAKER_AGENT_IDS,
  SPEAKER_AGENT_TMALL,
  SPEAKER_AGENT_XIAOAI,
} from './houseMarkerConstants';
import HouseMarkerAnchorDevice from './HouseMarkerAnchorDevice.vue';
import HouseYuyinDevicePanel from './HouseYuyinDevicePanel.vue';

const props = withDefaults(
  defineProps<{
    deviceId: string;
    name: string;
    localX: number;
    localY: number;
    localZ: number;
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

// 目前页面里只有两个驭音设备（小爱/天猫），用 deviceId 映射到 agentId。
// 之后新增驭音设备：只要在这里加映射即可。
const DEVICE_ID_TO_AGENT_ID: Record<string, string> = {
  'marker-speaker-xiaoai': SPEAKER_AGENT_XIAOAI,
  'marker-speaker-tmall': SPEAKER_AGENT_TMALL,
};

let speakerImagesCache: Record<string, string> | null = null;
let speakerImagesPromise: Promise<Record<string, string>> | null = null;

async function ensureSpeakerImages() {
  if (speakerImagesCache) return speakerImagesCache;
  if (speakerImagesPromise) return speakerImagesPromise;

  speakerImagesPromise = getLatestPhotoImages([
    ...HOUSE_SPEAKER_AGENT_IDS,
  ]).then((res) => {
    speakerImagesCache = res;
    return res;
  }).catch(() => {
    speakerImagesCache = {};
    return speakerImagesCache;
  });

  return speakerImagesPromise;
}

const agentId = computed(() => DEVICE_ID_TO_AGENT_ID[props.deviceId] ?? '');
const imageUrlRef = ref<string | null>(null);

watch(
  agentId,
  async (id) => {
    if (!id) {
      imageUrlRef.value = null;
      return;
    }
    const imgs = await ensureSpeakerImages();
    imageUrlRef.value = imgs[id] ?? null;
  },
  { immediate: true },
);
</script>

<template>
  <HouseMarkerAnchorDevice
    :marker-id="props.deviceId"
    :name="props.name"
    :local-x="props.localX"
    :local-y="props.localY"
    :local-z="props.localZ"
    :clickable="true"
    :online="props.online"
    :active="props.active"
    @toggle="emit('toggle', $event)"
  >
    <template #card="{ marker }">
      <slot name="card" :marker="marker">
        <HouseYuyinDevicePanel
          :agent-id="agentId"
          :display-name="props.name"
          :image-url="imageUrlRef || undefined"
          :online="marker.online"
          :active="props.active"
        />
      </slot>
    </template>
    <template v-if="slots['speaker-card']" #speaker-card="{ marker }">
      <slot name="speaker-card" :marker="marker" />
    </template>
  </HouseMarkerAnchorDevice>
</template>
