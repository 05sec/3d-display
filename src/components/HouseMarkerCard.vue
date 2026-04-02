<script setup lang="ts">
type MarkerFrame = {
  id: string;
  name: string;
  type: 'device' | 'speaker';
  clickable: boolean;
  imageUrl: string | null;
  online: boolean;
  x: number;
  y: number;
  visible: boolean;
};

const props = defineProps<{
  marker: MarkerFrame;
}>();
</script>

<template>
  <div
    class="pointer-events-none absolute left-0 top-0 h-0 w-0"
  >
    <div
      class="absolute left-0 top-0 w-[110px] -translate-y-1/2 origin-left animate-[house-line-h-grow_0.28s_ease-out_both] border-solid border-1 border-[rgba(0,255,255,0.8)]"
    />
    <div
      class="absolute left-[110px] top-0 h-[90px] -translate-x-1/2 origin-[50%_0] animate-[house-line-v-grow_0.28s_ease-out_0.24s_both] border-solid border-1 border-[rgba(0,255,255,0.8)]"
    />
    <div
      class="absolute left-[110px] top-[90px] flex h-[300px] w-[400px] origin-top-left flex-col overflow-hidden border-2 border-[rgba(0,255,255,0.6)] bg-[rgba(0,0,0,0.8)] shadow-[0_0_20px_rgba(0,255,255,0.3)] animate-[house-box-reveal_0.32s_ease-out_0.5s_both]"
    >
      <div
        class="flex min-h-0 flex-[0_0_50%] flex-col items-center justify-center gap-1 border-b border-[rgba(0,255,255,0.25)] px-2 py-1.5"
      >
        <slot name="header">
          <span class="text-[13px] font-bold text-[#00ffff] [text-shadow:0_0_8px_rgba(0,255,255,0.5)]">
            {{ props.marker.name }}
          </span>
          <span
            class="text-[10px] text-[#00ff88]"
            :class="!props.marker.online ? '!text-[#999]' : ''"
          >
            {{ props.marker.online ? '在线' : '离线' }}
          </span>
        </slot>
      </div>
      <div
        class="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden bg-[rgba(0,0,0,0.3)]"
      >
        <slot>
          <img
            v-if="props.marker.imageUrl"
            :src="props.marker.imageUrl"
            alt=""
            class="block h-auto max-h-full w-auto max-w-full object-contain"
          />
          <div
            v-else
            class="text-sm tracking-wide text-[rgba(157,253,255,0.9)] [text-shadow:0_0_8px_rgba(0,255,255,0.35)]"
          >
            实时图像暂不可用
          </div>
        </slot>
      </div>
    </div>
  </div>
</template>
