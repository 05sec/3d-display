<script setup lang="ts">
import { ref, watch } from 'vue';
import { getHistoryAudioList } from '@/api/statistic';
import type { YuyinMicRecord } from '@/api/types';
import { useYuyinMicPlayback } from '@/composables/useYuyinMicPlayback';

const props = defineProps<{
  agentId: string;
  /** 场景里展示的设备名 */
  displayName: string;
  active: boolean;
  imageUrl?: string;
  online: boolean;
}>();

const listRef = ref<YuyinMicRecord[]>([]);
const loadingRef = ref(false);
const errorRef = ref<string | null>(null);
const { toggle, isPlaying, stop } = useYuyinMicPlayback();
const autoPlayStartedRef = ref(false);

async function loadList() {
  const id = props.agentId?.trim();
  if (!id) {
    listRef.value = [];
    return;
  }
  loadingRef.value = true;
  errorRef.value = null;
  try {
    const list = await getHistoryAudioList(id, 40);
    listRef.value = list;
  } catch (e) {
    errorRef.value = '暂无音频';
    listRef.value = [];
  } finally {
    loadingRef.value = false;
  }
}

watch(
  () => props.agentId,
  () => {
    autoPlayStartedRef.value = false;
    void loadList();
  },
  { immediate: true },
);

watch(
  () => props.active,
  async (active) => {
    if (!active) {
      autoPlayStartedRef.value = false;
      stop();
      return;
    }
    if (autoPlayStartedRef.value) return;
    // 等列表加载完成后再开播
    const candidates = listRef.value.filter((r) => canPlay(r));
    if (candidates.length === 0) return;
    autoPlayStartedRef.value = true;
    toggle(candidates[0]!);
  },
  { immediate: true },
);

// 列表异步加载完成后，如果卡片已展开且还未自动播放，则补触发一次
watch(
  () => listRef.value,
  () => {
    if (!props.active) return;
    if (autoPlayStartedRef.value) return;
    const candidates = listRef.value.filter((r) => canPlay(r));
    if (candidates.length === 0) return;
    autoPlayStartedRef.value = true;
    toggle(candidates[0]!);
  },
);

function formatTime(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('zh-CN', { hour12: false });
}

function rowKey(rec: YuyinMicRecord, index: number) {
  return rec.id ?? rec.path ?? `row-${index}`;
}

function canPlay(rec: YuyinMicRecord) {
  return Boolean(rec.path?.trim());
}

function rowLabel(rec: YuyinMicRecord, index: number) {
  // 第 0 条且在线时视为“实时录音”，不显示其时间
  if (props.online && index === 0) return '实时';
  return formatTime(rec.startAt);
}

function endLabel(rec: YuyinMicRecord, index: number) {
  // 不显示实时录音的时间（避免字段口径不同导致显示错）
  if (props.online && index === 0) return '';
  return rec.endAt ? formatTime(rec.endAt) : '—';
}
</script>

<template>
  <div
    class="pointer-events-auto flex h-full min-h-0 w-full flex-col gap-2 p-2 text-left text-[#9dfdff]"
  >
    <div
      class="flex shrink-0 flex-col gap-1 border-b border-[rgba(0,255,255,0.2)] pb-2"
    >
      <div class="flex items-center gap-2">
        <span class="text-[13px] font-bold text-[#00ffff] [text-shadow:0_0_8px_rgba(0,255,255,0.45)]">
          {{ displayName }}
        </span>
        <span
          class="text-[10px]"
          :class="online ? 'text-[#00ff88]' : 'text-[#999]'"
        >
          {{ online ? '在线' : '离线' }}
        </span>
      </div>
    </div>

    <div
      class="flex min-h-0 flex-[0_0_42%] flex-col overflow-hidden rounded border border-[rgba(0,255,255,0.2)] bg-[rgba(0,0,0,0.35)]"
    >
      <div class="shrink-0 border-b border-[rgba(0,255,255,0.15)] px-2 py-1 text-[10px] text-[rgba(157,253,255,0.85)]">
        最新图像
      </div>
      <div class="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-0">
        <img
          v-if="imageUrl"
          :src="imageUrl"
          alt=""
          class="block h-full max-h-full w-full object-contain"
        />
        <span v-else class="text-xs text-[rgba(157,253,255,0.75)]">暂无画面</span>
      </div>
    </div>

    <div class="flex min-h-0 min-w-0 flex-1 flex-col gap-1 overflow-hidden">
      <div
        class="shrink-0 border-b border-[rgba(0,255,255,0.15)] px-2 py-1 text-[10px] text-[rgba(157,253,255,0.85)]"
      >
        回传录音
      </div>
      <div
        v-if="loadingRef"
        class="text-xs text-[rgba(157,253,255,0.6)]"
      >
        加载中…
      </div>
      <div
        v-else-if="errorRef"
        class="flex min-h-0 flex-1 items-center justify-center px-2 text-xs text-[rgba(157,253,255,0.75)]"
      >
        {{ errorRef }}
      </div>
      <div
        v-else
        class="yuyin-audio-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5"
      >
        <div
          v-for="(rec, index) in listRef"
          :key="rowKey(rec, index)"
          class="flex w-full items-center gap-2 rounded border px-2 py-1.5 text-left text-[11px] transition-colors border-[rgba(0,255,255,0.15)] bg-[rgba(0,0,0,0.25)]"
        >
          <span class="w-14 shrink-0 text-[#00ffcc]">{{ rowLabel(rec, index) }}</span>
          <span class="min-w-0 flex-1 truncate text-[rgba(200,255,255,0.85)]">
            {{ endLabel(rec, index) }}
          </span>
          <span
            v-if="canPlay(rec)"
            class="cursor-pointer inline-flex items-center gap-1.5 rounded border px-3 py-1 text-[15px] transition-colors"
            :class="isPlaying(rec) ? 'border-[#ff6b6b]/55 bg-[#3b0c0c]/45 text-[#faa]' : 'border-[#2d6f92]/55 bg-[#103356]/45 text-[#7ecae8]'"
            @click.stop="toggle(rec)"
          >
            <span
              :class="isPlaying(rec) ? 'i-tabler-player-stop-filled' : 'i-tabler-player-play-filled'"
              class="text-[17px]"
            />
            {{ isPlaying(rec) ? '停止播放' : '播放录音' }}
          </span>
        </div>
        <p
          v-if="!listRef.length"
          class="py-2 text-center text-xs text-[rgba(157,253,255,0.55)]"
        >
          暂无音频
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.yuyin-audio-scroll {
  scrollbar-width: none; /* Firefox */
}
.yuyin-audio-scroll::-webkit-scrollbar {
  width: 0;
  height: 0;
}
.yuyin-audio-scroll::-webkit-scrollbar-thumb {
  background: transparent;
}
</style>
