<script setup lang="ts">
import { ref, useSlots, watch } from 'vue';
import { getAgentOnlineStatusFromDetail, getLatestPhotoImages } from '@/api/statistic';
import HouseMarkerAnchorDevice from './HouseMarkerAnchorDevice.vue';
import HouseYuyinDevicePanel from './HouseYuyinDevicePanel.vue';

const props = withDefaults(
  defineProps<{
    deviceId: string;
    agentId: string;
    name: string;
    localX: number;
    localY: number;
    localZ: number;
    active: boolean;
  }>(),
  {},
);

const emit = defineEmits<{
  (e: 'toggle', markerId: string): void;
}>();

const slots = useSlots();

let speakerImagesCache: Record<string, string> | null = null;
let speakerImagesPromise: Promise<Record<string, string>> | null = null;
const agentOnlineCache = new Map<string, boolean>();
const agentOnlinePromiseMap = new Map<string, Promise<boolean>>();

async function ensureSpeakerImages(agentId: string) {
  if (speakerImagesCache) return speakerImagesCache;
  if (speakerImagesPromise) return speakerImagesPromise;

  speakerImagesPromise = getLatestPhotoImages([agentId]).then((res) => {
    speakerImagesCache = res;
    return res;
  }).catch(() => {
    speakerImagesCache = {};
    return speakerImagesCache;
  });

  return speakerImagesPromise;
}

async function ensureAgentOnline(agentId: string) {
  if (agentOnlineCache.has(agentId)) return agentOnlineCache.get(agentId) ?? false;
  const pending = agentOnlinePromiseMap.get(agentId);
  if (pending) return pending;
  const p = getAgentOnlineStatusFromDetail(agentId).then((online) => {
    agentOnlineCache.set(agentId, online);
    return online;
  }).catch(() => false).finally(() => {
    agentOnlinePromiseMap.delete(agentId);
  });
  agentOnlinePromiseMap.set(agentId, p);
  return p;
}

const imageUrlRef = ref<string | null>(null);
const onlineRef = ref(false);

watch(
  () => props.agentId,
  async (id) => {
    const currentAgentId = id?.trim();
    if (!currentAgentId) {
      imageUrlRef.value = null;
      onlineRef.value = false;
      return;
    }
    const [imgs, online] = await Promise.all([
      ensureSpeakerImages(currentAgentId),
      ensureAgentOnline(currentAgentId),
    ]);
    const imageUrl = imgs[currentAgentId] ?? null;
    imageUrlRef.value = imageUrl;
    onlineRef.value = online;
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
    :online="onlineRef"
    :active="props.active"
    @toggle="emit('toggle', $event)"
  >
    <template #card="{ marker }">
      <slot name="card" :marker="marker">
        <HouseYuyinDevicePanel
          :agent-id="props.agentId"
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
