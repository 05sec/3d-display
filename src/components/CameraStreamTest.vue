<script setup lang="ts">
import Hls from 'hls.js';
import { nextTick, onBeforeUnmount, ref } from 'vue';
import {
  getHomeAssistantCameraHlsUrl,
  getHomeAssistantCameras,
  isHomeAssistantCameraAvailable,
  type HomeAssistantCamera,
} from '@/api/homeAssistantCamera';

type CameraTestItem = {
  entityId: string;
  name: string;
  rtspUrl: string;
};

const cameras: CameraTestItem[] = [
  {
    entityId: 'camera.xiaomi_2k_770a',
    name: '小米摄像头770A',
    rtspUrl: 'rtsp://192.168.112.172/main',
  },
  {
    entityId: 'camera.xiaomi_2k_2d07',
    name: '小米摄像头2D07',
    rtspUrl: 'rtsp://192.168.112.25/main',
  },
];

const selectedRef = ref<CameraTestItem>(cameras[0]!);
const cameraRef = ref<HomeAssistantCamera | null>(null);
const streamUrlRef = ref('');
const loadingRef = ref(false);
const errorRef = ref('');
const logsRef = ref<string[]>([]);
const videoRef = ref<HTMLVideoElement | null>(null);

let hls: Hls | null = null;

function log(message: string, data?: unknown) {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  const text = data === undefined ? message : `${message} ${JSON.stringify(data)}`;
  logsRef.value = [`${time}.${Date.now() % 1000} ${text}`, ...logsRef.value].slice(0, 80);
}

function destroyPlayer() {
  hls?.destroy();
  hls = null;
  const video = videoRef.value;
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
}

async function attachHls(url: string) {
  destroyPlayer();
  await nextTick();
  const video = videoRef.value;
  if (!video) {
    throw new Error('video 元素未挂载');
  }

  if (Hls.isSupported()) {
    hls = new Hls({
      lowLatencyMode: true,
      backBufferLength: 30,
      debug: false,
    });

    hls.on(Hls.Events.MEDIA_ATTACHED, () => log('hls media attached'));
    hls.on(Hls.Events.MANIFEST_LOADING, (_event, data) => log('hls manifest loading', data));
    hls.on(Hls.Events.MANIFEST_LOADED, (_event, data) => log('hls manifest loaded', {
      levels: data.levels?.length,
      url: data.url,
    }));
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      log('hls manifest parsed');
      void video.play().catch((e) => log('video.play rejected', String(e)));
    });
    hls.on(Hls.Events.FRAG_LOADED, (_event, data) => log('hls fragment loaded', {
      sn: data.frag.sn,
      level: data.frag.level,
    }));
    hls.on(Hls.Events.ERROR, (_event, data) => {
      log('hls error', {
        type: data.type,
        details: data.details,
        fatal: data.fatal,
        error: data.error?.message,
        response: data.response,
      });
      if (data.fatal) {
        errorRef.value = `${data.type}: ${data.details}`;
      }
    });

    hls.attachMedia(video);
    hls.loadSource(url);
    return;
  }

  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    log('native hls attach', { url });
    video.src = url;
    await video.play().catch((e) => log('video.play rejected', String(e)));
    return;
  }

  throw new Error('当前浏览器不支持 HLS 播放');
}

async function playCamera(item = selectedRef.value) {
  selectedRef.value = item;
  loadingRef.value = true;
  errorRef.value = '';
  streamUrlRef.value = '';
  destroyPlayer();
  log('start camera', item);

  try {
    const states = await getHomeAssistantCameras();
    const camera = states.find((state) => state.entityId === item.entityId) ?? null;
    cameraRef.value = camera;
    log('camera state', camera);
    if (!camera) {
      throw new Error('HA 未返回该 camera 实体');
    }
    if (!isHomeAssistantCameraAvailable(camera)) {
      throw new Error(`摄像头状态不可用: ${camera.state}`);
    }
    const url = await getHomeAssistantCameraHlsUrl(item.entityId);
    streamUrlRef.value = url;
    log('hls url', { url });
    await attachHls(url);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    errorRef.value = message;
    log('play failed', message);
  } finally {
    loadingRef.value = false;
  }
}

onBeforeUnmount(() => destroyPlayer());
</script>

<template>
  <div class="min-h-full bg-[#071014] p-6 text-[#d8fbff]">
    <div class="mx-auto flex max-w-6xl flex-col gap-5">
      <header class="flex items-end justify-between gap-4 border-b border-cyan-400/20 pb-4">
        <div>
          <h1 class="text-2xl font-semibold text-cyan-200">摄像头视频流测试</h1>
          <p class="mt-1 text-sm text-cyan-100/70">
            独立验证 Home Assistant HLS 播放链路，不经过 3D 场景。
          </p>
        </div>
        <a class="text-sm text-cyan-200 underline" href="/">返回大屏</a>
      </header>

      <section class="grid grid-cols-1 gap-3 md:grid-cols-2">
        <button
          v-for="item in cameras"
          :key="item.entityId"
          class="rounded border px-4 py-3 text-left transition"
          :class="selectedRef.entityId === item.entityId ? 'border-cyan-300 bg-cyan-300/15' : 'border-cyan-500/20 bg-black/20 hover:border-cyan-300/70'"
          @click="playCamera(item)"
        >
          <div class="text-base font-semibold text-cyan-100">{{ item.name }}</div>
          <div class="mt-1 text-xs text-cyan-100/70">{{ item.entityId }}</div>
          <div class="mt-1 text-xs text-cyan-100/55">{{ item.rtspUrl }}</div>
        </button>
      </section>

      <main class="grid min-h-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section class="min-h-[520px] overflow-hidden rounded border border-cyan-400/20 bg-black">
          <video
            ref="videoRef"
            class="h-full min-h-[520px] w-full bg-black object-contain"
            autoplay
            muted
            playsinline
            controls
          />
        </section>

        <aside class="flex min-h-0 flex-col gap-4">
          <div class="rounded border border-cyan-400/20 bg-black/30 p-4">
            <div class="text-sm font-semibold text-cyan-100">当前状态</div>
            <dl class="mt-3 space-y-2 text-xs text-cyan-100/75">
              <div><dt class="inline text-cyan-100/45">设备：</dt><dd class="inline">{{ selectedRef.name }}</dd></div>
              <div><dt class="inline text-cyan-100/45">HA：</dt><dd class="inline">{{ cameraRef?.state || '-' }}</dd></div>
              <div><dt class="inline text-cyan-100/45">加载：</dt><dd class="inline">{{ loadingRef ? '加载中' : '空闲' }}</dd></div>
              <div><dt class="inline text-cyan-100/45">错误：</dt><dd class="inline text-red-200">{{ errorRef || '-' }}</dd></div>
            </dl>
            <button
              class="mt-4 w-full rounded border border-cyan-300/60 bg-cyan-300/15 px-3 py-2 text-sm text-cyan-100 hover:bg-cyan-300/25"
              @click="playCamera()"
            >
              重新拉流
            </button>
          </div>

          <div class="rounded border border-cyan-400/20 bg-black/30 p-4">
            <div class="text-sm font-semibold text-cyan-100">HLS 地址</div>
            <p class="mt-2 break-all text-xs text-cyan-100/70">{{ streamUrlRef || '-' }}</p>
          </div>

          <div class="rounded border border-cyan-400/20 bg-black/30 p-4">
            <div class="text-sm font-semibold text-cyan-100">RTSP 直连</div>
            <p class="mt-2 text-xs leading-5 text-cyan-100/70">
              浏览器不能直接播放 RTSP。如果 HA HLS 仍不可用，需要加本地转码/网关把 RTSP 转成 HLS、WebRTC 或 MJPEG。
            </p>
          </div>
        </aside>
      </main>

      <section class="rounded border border-cyan-400/20 bg-black/30 p-4">
        <div class="mb-3 text-sm font-semibold text-cyan-100">播放日志</div>
        <div class="max-h-72 overflow-auto font-mono text-xs leading-5 text-cyan-100/70">
          <div v-for="line in logsRef" :key="line">{{ line }}</div>
          <div v-if="!logsRef.length" class="text-cyan-100/40">暂无日志</div>
        </div>
      </section>
    </div>
  </div>
</template>
