<script setup lang="ts">
import Hls from 'hls.js';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import {
  getHomeAssistantCameraHlsUrl,
  getHomeAssistantCameras,
  isHomeAssistantCameraAvailable,
  type HomeAssistantCamera,
} from '@/api/homeAssistantCamera';

const props = defineProps<{
  entityId: string;
  displayName: string;
  active: boolean;
}>();

const cameraRef = ref<HomeAssistantCamera | null>(null);
const streamUrlRef = ref<string | null>(null);
const videoRef = ref<HTMLVideoElement | null>(null);
const loadingRef = ref(false);
const errorRef = ref<string | null>(null);

let hls: Hls | null = null;

const onlineRef = computed(() => {
  const camera = cameraRef.value;
  return camera ? isHomeAssistantCameraAvailable(camera) : false;
});

async function loadCameraFrame() {
  const entityId = props.entityId.trim();
  if (!entityId) return;

  loadingRef.value = !streamUrlRef.value;
  errorRef.value = null;
  try {
    const cameras = await getHomeAssistantCameras();
    const camera = cameras.find((item) => item.entityId === entityId) ?? null;
    cameraRef.value = camera;
    if (!camera) {
      streamUrlRef.value = null;
      errorRef.value = '未找到摄像头实体';
      return;
    }
    if (!isHomeAssistantCameraAvailable(camera)) {
      streamUrlRef.value = null;
      errorRef.value = '摄像头离线';
      return;
    }
    streamUrlRef.value = await getHomeAssistantCameraHlsUrl(camera.entityId);
  } catch (e) {
    streamUrlRef.value = null;
    errorRef.value = e instanceof Error ? e.message : '画面加载失败';
  } finally {
    loadingRef.value = false;
  }
}

function destroyPlayer() {
  hls?.destroy();
  hls = null;
  const video = videoRef.value;
  if (video) {
    video.removeAttribute('src');
    video.load();
  }
}

async function attachPlayer(url: string | null) {
  destroyPlayer();
  if (!url) return;
  await nextTick();
  const video = videoRef.value;
  if (!video) return;

  if (Hls.isSupported()) {
    hls = new Hls({
      lowLatencyMode: true,
      backBufferLength: 30,
    });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) {
        errorRef.value = '视频流播放失败';
      }
    });
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      void video.play().catch(() => {});
    });
    return;
  }

  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    void video.play().catch(() => {});
    return;
  }

  errorRef.value = '当前浏览器不支持 HLS 播放';
}

function stopRefresh() {
  destroyPlayer();
  streamUrlRef.value = null;
}

function startRefresh() {
  stopRefresh();
  void loadCameraFrame();
}

watch(
  () => [props.entityId, props.active] as const,
  ([, active]) => {
    if (!active) {
      stopRefresh();
      return;
    }
    startRefresh();
  },
  { immediate: true },
);

watch(
  () => streamUrlRef.value,
  (url) => {
    void attachPlayer(url);
  },
);

onBeforeUnmount(() => stopRefresh());
</script>

<template>
  <div class="pointer-events-auto flex h-full min-h-0 w-full flex-col gap-2 p-2 text-left text-[#9dfdff]">
    <div class="flex shrink-0 flex-col gap-1 border-b border-[rgba(0,255,255,0.2)] pb-2">
      <div class="flex items-center gap-2">
        <span class="text-[13px] font-bold text-[#00ffff] [text-shadow:0_0_8px_rgba(0,255,255,0.45)]">
          {{ cameraRef?.name || displayName }}
        </span>
        <span
          class="text-[10px]"
          :class="onlineRef ? 'text-[#00ff88]' : 'text-[#999]'"
        >
          {{ onlineRef ? '在线' : '离线' }}
        </span>
      </div>
      <div class="truncate text-[10px] text-[rgba(157,253,255,0.68)]">
        {{ entityId }}
      </div>
    </div>

    <div class="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded border border-[rgba(0,255,255,0.2)] bg-[rgba(0,0,0,0.35)]">
      <video
        v-if="streamUrlRef"
        ref="videoRef"
        autoplay
        muted
        playsinline
        controls
        class="block h-full max-h-full w-full object-contain"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center px-4 text-center text-xs text-[rgba(157,253,255,0.75)]"
      >
        {{ loadingRef ? '加载画面中...' : (errorRef || '暂无画面') }}
      </div>
    </div>
  </div>
</template>
