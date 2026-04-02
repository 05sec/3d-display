<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, ref, shallowRef, useSlots } from 'vue';
import { HouseAssets, HouseScreen } from './house';
import HouseMarkerAnchorDevice from './HouseMarkerAnchorDevice.vue';
import HouseYuyinDevice from './HouseYuyinDevice.vue';
import { HOUSE_SCREEN_KEY } from './houseScreenInjection';

const emit = defineEmits<{
  (e: 'panel-visibility-change', visible: boolean): void;
  (e: 'rotation-paused-change', paused: boolean): void;
}>();

const slots = useSlots();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const activeCanvasScreen = shallowRef<HouseScreen | null>(null);
provide(HOUSE_SCREEN_KEY, activeCanvasScreen);

const assets = shallowRef<HouseAssets | null>(null);
const activeMarkerId = ref<string | null>(null);
const manualPauseRotation = true;

const handleFullscreenChange = () => {
  activeCanvasScreen.value?.setFullscreenMode?.(!!document.fullscreenElement);
};

function syncSceneState() {
  const pausedByMarker = !!activeMarkerId.value;
  const paused = manualPauseRotation || pausedByMarker;
  activeCanvasScreen.value?.setRotationPaused(paused);
  emit('panel-visibility-change', !pausedByMarker);
  emit('rotation-paused-change', paused);
}

function handleToggleMarker(markerId: string) {
  activeMarkerId.value = activeMarkerId.value === markerId ? null : markerId;
  syncSceneState();
}

onMounted(() => {
  const canvas = canvasRef.value;
  if (!canvas) {
    console.error('Canvas element not found in HouseCanvas.');
    return;
  }

  assets.value = new HouseAssets();
  assets.value.instance.on('onLoad', async () => {
    if (!canvas || !assets.value) return;

    activeCanvasScreen.value = new HouseScreen(canvas, assets.value, {});
    const screen = activeCanvasScreen.value;

    syncSceneState();
    handleFullscreenChange();
    screen.time.resume();
    screen.animateTl?.timeScale(1);
    screen.animateTl?.play();
  });

  document.addEventListener('fullscreenchange', handleFullscreenChange);
});

onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange);
  activeCanvasScreen.value?.setFullscreenMode?.(false);
  if (activeCanvasScreen.value?.animateTl) {
    activeCanvasScreen.value.animateTl.kill();
  }
  activeCanvasScreen.value?.destroy();
  activeCanvasScreen.value = null;

  assets.value?.instance?.destroy();
  assets.value = null;
});
</script>

<template>
  <div class="absolute inset-0 z-[1]">
    <canvas
      id="canvas-screen"
      ref="canvasRef"
      class="absolute inset-0 h-full w-full"
    />
    <div class="pointer-events-none absolute inset-0 z-30">
      <HouseMarkerAnchorDevice
        marker-id="marker-door-lock"
        name="米家智能门锁pro"
        :local-x="-10.2"
        :local-y="2"
        :local-z="-6.8"
        :active="activeMarkerId === 'marker-door-lock'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseYuyinDevice
        device-id="marker-speaker-xiaoai"
        name="小爱触屏音箱8"
        :local-x="1"
        :local-y="1"
        :local-z="-5.2"
        :active="activeMarkerId === 'marker-speaker-xiaoai'"
        @toggle="handleToggleMarker"
      >
        <template v-if="slots.card" #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template v-if="slots['speaker-card']" #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseYuyinDevice>
      <HouseYuyinDevice
        device-id="marker-speaker-tmall"
        name="天猫精灵CC8Pro"
        :local-x="2.2"
        :local-y="1"
        :local-z="-5.4"
        :active="activeMarkerId === 'marker-speaker-tmall'"
        @toggle="handleToggleMarker"
      >
        <template v-if="slots.card" #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template v-if="slots['speaker-card']" #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseYuyinDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-router-4a"
        name="小米路由器4A千兆版"
        :local-x="3.6"
        :local-y="0.2"
        :local-z="6.8"
        :active="activeMarkerId === 'marker-router-4a'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-tv"
        name="红米智能电视"
        :local-x="-10.8"
        :local-y="1.4"
        :local-z="0.2"
        :active="activeMarkerId === 'marker-tv'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-presence"
        name="小米人在传感器2S"
        :local-x="-10.8"
        :local-y="0.4"
        :local-z="0.5"
        :active="activeMarkerId === 'marker-presence'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-gateway"
        name="米家多模网关2"
        :local-x="-10.8"
        :local-y="0.4"
        :local-z="-0.5"
        :active="activeMarkerId === 'marker-gateway'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-camera-c500"
        name="米家摄像头C500 双摄版"
        :local-x="-10.6"
        :local-y="3.8"
        :local-z="7.2"
        :active="activeMarkerId === 'marker-camera-c500'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-ceiling-light"
        name="米家客厅吸顶灯"
        :local-x="-5"
        :local-y="3.8"
        :local-z="0"
        :active="activeMarkerId === 'marker-ceiling-light'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-vacuum"
        name="米家扫地机器人5pro"
        :local-x="-9.7"
        :local-y="0.1"
        :local-z="6.8"
        :active="activeMarkerId === 'marker-vacuum'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
      <HouseMarkerAnchorDevice
        marker-id="marker-ac"
        name="米家空调（健康风1.5匹）"
        :local-x="-5"
        :local-y="1.3"
        :local-z="6.6"
        :active="activeMarkerId === 'marker-ac'"
        @toggle="handleToggleMarker"
      >
        <template #card="{ marker }">
          <slot name="card" :marker="marker" />
        </template>
        <template #speaker-card="{ marker }">
          <slot name="speaker-card" :marker="marker" />
        </template>
      </HouseMarkerAnchorDevice>
    </div>
  </div>
</template>
