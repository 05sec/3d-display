import {
  HOME_ASSISTANT_BROWSER_BASE_URL,
  HOME_ASSISTANT_BROWSER_WS_URL,
  HOME_ASSISTANT_TOKEN,
} from './config';
import {
  buildHomeAssistantCameraProxyUrl,
  buildHomeAssistantHlsPlaylistUrl,
  buildHomeAssistantImageUrl as buildHomeAssistantImageUrlWithBase,
  buildHomeAssistantWebSocketUrl,
  isHomeAssistantCameraAvailable,
  normalizeHomeAssistantCameraStates,
  type HomeAssistantCamera,
  type HomeAssistantState,
} from './homeAssistantCameraUtils';

export {
  buildHomeAssistantCameraProxyUrl,
  buildHomeAssistantWebSocketUrl,
  isHomeAssistantCameraAvailable,
  normalizeHomeAssistantCameraStates,
  type HomeAssistantCamera,
  type HomeAssistantState,
};

function trimSlash(raw: string) {
  return raw.trim().replace(/\/+$/, '');
}

export function buildHomeAssistantImageUrl(pathOrUrl: string, time = Date.now()) {
  return buildHomeAssistantImageUrlWithBase(HOME_ASSISTANT_BROWSER_BASE_URL, pathOrUrl, time);
}

export function buildHomeAssistantHlsUrl(pathOrUrl: string) {
  return buildHomeAssistantHlsPlaylistUrl(HOME_ASSISTANT_BROWSER_BASE_URL, pathOrUrl);
}

function getHomeAssistantBrowserWebSocketUrl() {
  if (HOME_ASSISTANT_BROWSER_WS_URL) {
    return HOME_ASSISTANT_BROWSER_WS_URL;
  }
  return buildHomeAssistantWebSocketUrl(HOME_ASSISTANT_BROWSER_BASE_URL);
}

async function homeAssistantRequest<T>(path: string): Promise<T> {
  if (!HOME_ASSISTANT_TOKEN) {
    throw new Error('未配置 Home Assistant token');
  }
  const url = `${trimSlash(HOME_ASSISTANT_BROWSER_BASE_URL)}/${path.replace(/^\/+/, '')}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${HOME_ASSISTANT_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`Home Assistant 请求失败: ${response.status}`);
  }
  return await response.json() as T;
}

export async function getHomeAssistantCameras() {
  const states = await homeAssistantRequest<HomeAssistantState[]>('/api/states');
  return normalizeHomeAssistantCameraStates(states);
}

export async function getHomeAssistantCameraHlsUrl(entityId: string): Promise<string> {
  if (!HOME_ASSISTANT_TOKEN) {
    throw new Error('未配置 Home Assistant token');
  }

  return await new Promise((resolve, reject) => {
    const ws = new WebSocket(getHomeAssistantBrowserWebSocketUrl());
    const timeout = window.setTimeout(() => {
      ws.close();
      reject(new Error('获取摄像头视频流超时'));
    }, 12000);

    function cleanup() {
      window.clearTimeout(timeout);
      ws.removeEventListener('message', onMessage);
      ws.removeEventListener('error', onError);
      ws.removeEventListener('close', onClose);
    }

    function fail(error: Error) {
      cleanup();
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      reject(error);
    }

    function onError() {
      fail(new Error('Home Assistant WebSocket 连接失败'));
    }

    function onClose() {
      fail(new Error('Home Assistant WebSocket 已断开'));
    }

    function onMessage(event: MessageEvent<string>) {
      const msg = JSON.parse(event.data) as {
        id?: number;
        type?: string;
        success?: boolean;
        result?: { url?: string };
        error?: { message?: string };
      };

      if (msg.type === 'auth_required') {
        ws.send(JSON.stringify({ type: 'auth', access_token: HOME_ASSISTANT_TOKEN }));
        return;
      }

      if (msg.type === 'auth_invalid') {
        fail(new Error('Home Assistant token 无效'));
        return;
      }

      if (msg.type === 'auth_ok') {
        ws.send(JSON.stringify({
          id: 1,
          type: 'camera/stream',
          entity_id: entityId,
          format: 'hls',
        }));
        return;
      }

      if (msg.type === 'result' && msg.id === 1) {
        cleanup();
        ws.close();
        if (!msg.success || !msg.result?.url) {
          reject(new Error(msg.error?.message || '摄像头未返回视频流地址'));
          return;
        }
        resolve(buildHomeAssistantHlsUrl(msg.result.url));
      }
    }

    ws.addEventListener('message', onMessage);
    ws.addEventListener('error', onError);
    ws.addEventListener('close', onClose);
  });
}
