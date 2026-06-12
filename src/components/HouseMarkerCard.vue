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
    class="house-marker-card-root pointer-events-none absolute left-0 top-0 z-50 h-0 w-0"
  >
    <div
      class="house-marker-line-h absolute left-0 top-0 w-[110px] -translate-y-1/2 origin-left animate-[house-line-h-grow_0.28s_ease-out_both] border-solid border-1 border-[rgba(0,255,255,0.8)]"
    />
    <div
      class="house-marker-line-v absolute left-[110px] top-0 h-[90px] -translate-x-1/2 origin-[50%_0] animate-[house-line-v-grow_0.28s_ease-out_0.24s_both] border-solid border-1 border-[rgba(0,255,255,0.8)]"
    />
    <div
      class="house-marker-box absolute left-[110px] top-[90px] flex h-[300px] w-[400px] origin-top-left flex-col overflow-hidden border-2 border-[rgba(0,255,255,0.6)] bg-[rgba(0,0,0,0.8)] shadow-[0_0_20px_rgba(0,255,255,0.3)] animate-[house-box-reveal_0.32s_ease-out_0.5s_both]"
    >
      <div class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <slot :marker="props.marker" />
      </div>
    </div>
  </div>
</template>
