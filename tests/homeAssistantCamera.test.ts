import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildHomeAssistantCameraProxyUrl,
  buildHomeAssistantHlsPlaylistUrl,
  buildHomeAssistantWebSocketUrl,
  isHomeAssistantCameraAvailable,
  normalizeHomeAssistantCameraStates,
} from '../src/api/homeAssistantCameraUtils.ts';

test('builds camera proxy URL with encoded entity id and timestamp', () => {
  assert.equal(
    buildHomeAssistantCameraProxyUrl('http://ha.local:8123/', 'camera.xiaomi_2k_770a', 1777276800000),
    'http://ha.local:8123/api/camera_proxy/camera.xiaomi_2k_770a?time=1777276800000',
  );
});

test('normalizes only camera states and preserves frontend fields', () => {
  const cameras = normalizeHomeAssistantCameraStates([
    {
      entity_id: 'sensor.temperature',
      state: '23',
      attributes: { friendly_name: '温度' },
    },
    {
      entity_id: 'camera.xiaomi_2k_770a',
      state: 'idle',
      attributes: {
        friendly_name: '小米摄像头770A',
        entity_picture: '/api/camera_proxy/camera.xiaomi_2k_770a?token=abc',
        access_token: 'abc',
      },
    },
  ]);

  assert.deepEqual(cameras, [
    {
      entityId: 'camera.xiaomi_2k_770a',
      name: '小米摄像头770A',
      state: 'idle',
      entityPicture: '/api/camera_proxy/camera.xiaomi_2k_770a?token=abc',
      hasAccessToken: true,
    },
  ]);
});

test('treats unavailable and unknown cameras as offline', () => {
  assert.equal(isHomeAssistantCameraAvailable({ state: 'idle' }), true);
  assert.equal(isHomeAssistantCameraAvailable({ state: 'streaming' }), true);
  assert.equal(isHomeAssistantCameraAvailable({ state: 'unavailable' }), false);
  assert.equal(isHomeAssistantCameraAvailable({ state: 'unknown' }), false);
});

test('builds Home Assistant websocket URL from http and https bases', () => {
  assert.equal(
    buildHomeAssistantWebSocketUrl('http://ha.local:8123/'),
    'ws://ha.local:8123/api/websocket',
  );
  assert.equal(
    buildHomeAssistantWebSocketUrl('https://ha.example.com'),
    'wss://ha.example.com/api/websocket',
  );
});

test('resolves HLS playlist path against Home Assistant base URL', () => {
  assert.equal(
    buildHomeAssistantHlsPlaylistUrl('http://ha.local:8123/', '/api/hls/abc/master_playlist.m3u8'),
    'http://ha.local:8123/api/hls/abc/master_playlist.m3u8',
  );
});
