import { onUnmounted, ref } from 'vue';
import { API_CONFIG } from '@/api/config';
import { buildYuyinAudioRecordUrl } from '@/api/statistic';
import type { YuyinMicRecord } from '@/api/types';

export function micRecordPlaybackKey(rec: { id?: string; path?: string }): string {
  const id = rec.id?.trim();
  if (id) return id;
  const path = rec.path?.trim();
  if (path) return `path:${path}`;
  return '';
}

/**
 * 驭音历史录音播放：Bearer 鉴权下用 fetch+blob 再交给 HTMLAudioElement（与驭音前端直链思路一致）
 */
export function useYuyinMicPlayback() {
  const playingKeyRef = ref('');
  const playingAudioRef = ref<HTMLAudioElement | null>(null);
  const playingBlobUrlRef = ref<string | null>(null);

  function revokeBlob() {
    const u = playingBlobUrlRef.value;
    if (u) {
      URL.revokeObjectURL(u);
      playingBlobUrlRef.value = null;
    }
  }

  function stop() {
    const audio = playingAudioRef.value;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      playingAudioRef.value = null;
    }
    revokeBlob();
    playingKeyRef.value = '';
  }

  function isPlaying(rec: YuyinMicRecord) {
    const key = micRecordPlaybackKey(rec);
    return key !== '' && playingKeyRef.value === key;
  }

  async function toggle(rec: YuyinMicRecord) {
    const path = rec.path?.trim();
    if (!path) return;
    const key = micRecordPlaybackKey(rec);
    if (!key) return;
    if (playingKeyRef.value === key) {
      stop();
      return;
    }
    const url = buildYuyinAudioRecordUrl(path);
    if (!url) return;
    try {
      stop();
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${API_CONFIG.token}` },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      playingBlobUrlRef.value = blobUrl;
      const audio = new Audio(blobUrl);
      audio.preload = 'none';
      audio.onended = () => {
        if (playingAudioRef.value === audio) {
          stop();
        }
      };
      await audio.play();
      playingAudioRef.value = audio;
      playingKeyRef.value = key;
    } catch {
      stop();
      console.warn('[驭音] 音频播放失败');
    }
  }

  onUnmounted(() => {
    stop();
  });

  return {
    playingKeyRef,
    toggle,
    stop,
    isPlaying,
  };
}
