import { API_CONFIG, YUYIN_BASE_URL } from './config';
import type {
  GetStatisticForScreenParams,
  GetStatisticForScreenResponse,
  GetAgentCountResponse,
  GetInnerNetDeviceCountParams,
  GetInnerNetDeviceCountResponse,
  GetAgentMicRecordCountParams,
  GetAgentMicRecordCountResponse,
  GetAgentPhotoCountParams,
  GetAgentPhotoCountResponse,
  ApiResponse,
  LoginResponse,
  RealtimePhotoItem,
  RealtimePhotoListResponse,
  YuyinMicRecord,
} from './types';

/**
 * 格式化时间戳为 ISO 8601 格式
 */
function formatTimestamp(dateTimeLocal: string | null | undefined): string | undefined {
  if (!dateTimeLocal) return undefined;
  return new Date(dateTimeLocal).toISOString();
}

/**
 * 通用请求函数
 */
async function request<T>(
  url: string,
  options: RequestInit = {},
  requestOptions: { skipAuth?: boolean; retryOnUnauthorized?: boolean } = {}
): Promise<ApiResponse<T>> {
  const { skipAuth = false, retryOnUnauthorized = true } = requestOptions;
  const response = await fetch(`${API_CONFIG.baseUrl}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(skipAuth ? {} : { 'Authorization': `Bearer ${API_CONFIG.token}` }),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (response.status === 401 && retryOnUnauthorized && !skipAuth) {
    await loginAndRefreshToken();
    return request<T>(url, options, { ...requestOptions, retryOnUnauthorized: false });
  }
  
  if (!response.ok) {
    throw new Error(`请求失败: ${response.status} - ${JSON.stringify(data)}`);
  }

  return data;
}

function unwrapResponseData<T>(response: ApiResponse<T>): T {
  return (response.data ?? (response as unknown as T));
}

let loginPromise: Promise<string> | null = null;

function getByPath(source: unknown, path: string[]): unknown {
  let current = source as Record<string, unknown> | undefined;
  for (const key of path) {
    if (!current || typeof current !== 'object' || !(key in current)) {
      return undefined;
    }
    current = current[key] as Record<string, unknown>;
  }
  return current;
}

function pickToken(payload: unknown): string | undefined {
  const candidates = [
    getByPath(payload, ['token']),
    getByPath(payload, ['accessToken']),
    getByPath(payload, ['data', 'token']),
    getByPath(payload, ['data', 'accessToken']),
    getByPath(payload, ['data', 'jwt']),
    getByPath(payload, ['result', 'token']),
  ];
  return candidates.find((value) => typeof value === 'string' && value.length > 0) as string | undefined;
}

async function loginAndRefreshToken(): Promise<string> {
  if (loginPromise) return loginPromise;

  loginPromise = (async () => {
    const response = await request<LoginResponse>(
      '/gapi/auth/v1/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=UTF-8',
        },
        body: JSON.stringify({
          username: API_CONFIG.username,
          password: API_CONFIG.password,
        }),
      },
      { skipAuth: true, retryOnUnauthorized: false }
    );

    const token = pickToken(response);
    if (!token) {
      throw new Error(`登录成功但未返回 token: ${JSON.stringify(response)}`);
    }
    API_CONFIG.token = token;
    return token;
  })();

  try {
    return await loginPromise;
  } finally {
    loginPromise = null;
  }
}

function normalizeImageUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl) return null;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:')) {
    return rawUrl;
  }
  if (rawUrl.startsWith('/')) {
    return `${API_CONFIG.baseUrl}${rawUrl}`;
  }
  return `${API_CONFIG.baseUrl}/${rawUrl}`;
}

function extractRealtimeList(payload: unknown): RealtimePhotoItem[] {
  const candidates = [
    getByPath(payload, ['data', 'list']),
    getByPath(payload, ['data', 'items']),
    getByPath(payload, ['data', 'records']),
    getByPath(payload, ['list']),
    getByPath(payload, ['items']),
    getByPath(payload, ['records']),
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as RealtimePhotoItem[];
    }
  }
  return [];
}

function pickImageUrl(item: RealtimePhotoItem): string | null {
  const candidates = [
    item.imageUrl,
    item.photoUrl,
    item.url,
    item.path,
    item.fileUrl,
    item.coverUrl,
    item.thumbnailUrl,
    getByPath(item, ['photo', 'url']),
    getByPath(item, ['image', 'url']),
  ];

  for (const candidate of candidates) {
    const normalized = normalizeImageUrl(candidate);
    if (normalized) return normalized;
  }
  return null;
}

export async function getRealtimePhotoList(pageSize = 20): Promise<RealtimePhotoItem[]> {
  const response = await request<RealtimePhotoListResponse>(
    `/gapi/agent/v1/photo/realtime/list?pageSize=${pageSize}`,
    { method: 'GET' }
  );
  return extractRealtimeList(response);
}

/**
 * 驭音：历史录音列表（HTTP GET，与驭音前端 `HistoryAudioList` 一致）
 */
export async function getHistoryAudioList(
  agentId: string,
  pageSize = 30,
): Promise<YuyinMicRecord[]> {
  if (!agentId.trim()) return [];
  const q = new URLSearchParams({ agentId, pageSize: String(pageSize) });
  const response = await request<unknown>(
    `/gapi/agent/v1/audio/history/list?${q.toString()}`,
    { method: 'GET' },
  );
  const raw = unwrapResponseData(response);
  if (Array.isArray(raw)) {
    return raw as YuyinMicRecord[];
  }
  const obj = raw as Record<string, unknown> | null | undefined;
  if (obj && Array.isArray(obj.list)) {
    return obj.list as YuyinMicRecord[];
  }
  const nested = getByPath(obj, ['data', 'list']);
  return Array.isArray(nested) ? (nested as YuyinMicRecord[]) : [];
}

/** 将录音 path 拼成可请求的驭音音频 URL（需带 Bearer 时用 fetch+blob 播放） */
export function buildYuyinAudioRecordUrl(path: string): string {
  const p = path.trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  const base = YUYIN_BASE_URL.replace(/\/+$/, '');
  const seg = p.replace(/^\/+/, '');
  return `${base}/api/agent/audio/record/${seg}`;
}

export async function getSpeakerRealtimeImages(agentIds: string[]): Promise<Record<string, string>> {
  const list = await getRealtimePhotoList(20);
  const result: Record<string, string> = {};
  const idSet = new Set(agentIds.filter(Boolean));
  if (!idSet.size) return result;

  for (const item of list) {
    const agentId = item.agentId;
    if (typeof agentId !== 'string' || !idSet.has(agentId)) continue;
    const imageUrl = pickImageUrl(item);
    if (!imageUrl) continue;
    result[agentId] = imageUrl;
  }

  return result;
}

/**
 * 驭音：获取“最新图像”
 * 与驭音驾驶舱右侧逻辑一致：对每个 agent 拉 `photo/list`，取最新一条（pageSize=1 / 按 createdAt 再兜底）。
 */
export async function getLatestPhotoImages(
  agentIds: string[],
  pageSize = 1,
): Promise<Record<string, string>> {
  const idSet = new Set(agentIds.filter(Boolean));
  const result: Record<string, string> = {};
  if (!idSet.size) return result;

  // 这里 agent 数量很少（音箱 2 个），直接顺序请求更稳避免并发压测
  for (const agentId of idSet) {
    const q = new URLSearchParams({
      agentId,
      pageIndex: '0',
      pageSize: String(pageSize),
    });
    const response = await request<RealtimePhotoListResponse>(
      `/gapi/agent/v1/photo/list?${q.toString()}`,
      { method: 'GET' },
    );
    const list = extractRealtimeList(response);
    if (!list.length) continue;

    const latest = [...list].sort((a, b) => {
      const ta = photoTimestamp(a);
      const tb = photoTimestamp(b);
      return tb - ta;
    })[0];
    if (!latest) continue;

    const imageUrl = pickImageUrl(latest);
    if (!imageUrl) continue;
    result[agentId] = imageUrl;
  }
  return result;
}

function parseOnlineFlag(raw: unknown): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw === 1;
  if (typeof raw === 'string') {
    const val = raw.trim().toLowerCase();
    if (['1', 'true', 'online', 'connected', 'alive', 'up'].includes(val)) return true;
    if (['0', 'false', 'offline', 'disconnected', 'dead', 'down'].includes(val)) return false;
  }
  return null;
}

function extractAgentOnlineFromDetail(payload: unknown): boolean {
  const obj = (payload ?? {}) as Record<string, unknown>;
  const candidates = [
    obj.online,
    obj.isOnline,
    obj.isAlive,
    obj.connected,
    obj.status,
    obj.state,
    obj.connectStatus,
    getByPath(obj, ['agent', 'online']),
    getByPath(obj, ['agent', 'isOnline']),
    getByPath(obj, ['data', 'online']),
    getByPath(obj, ['data', 'isOnline']),
    getByPath(obj, ['data', 'status']),
    getByPath(obj, ['data', 'state']),
  ];
  for (const candidate of candidates) {
    const parsed = parseOnlineFlag(candidate);
    if (parsed !== null) return parsed;
  }
  return false;
}

/**
 * 获取终端详情在线状态（优先走详情接口，不再用图像数据推断）。
 * 由于不同环境接口入参与返回字段可能存在差异，这里做 GET/POST 双口径兼容。
 */
export async function getAgentOnlineStatusFromDetail(agentId: string): Promise<boolean> {
  const id = agentId.trim();
  if (!id) return false;

  const q = new URLSearchParams({ agentId: id });
  const detailPath = '/gapi/agent/v1/agent/detail';

  try {
    const getRes = await request<unknown>(`${detailPath}?${q.toString()}`, { method: 'GET' });
    return extractAgentOnlineFromDetail(unwrapResponseData(getRes));
  } catch (_) {
    const postRes = await request<unknown>(
      detailPath,
      {
        method: 'POST',
        body: JSON.stringify({ agentId: id }),
      },
    );
    return extractAgentOnlineFromDetail(unwrapResponseData(postRes));
  }
}

function photoTimestamp(p: RealtimePhotoItem): number {
  const value = (p as any)?.createdAt ?? (p as any)?.updatedAt;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string' || typeof value === 'number') {
    const t = new Date(value).getTime();
    if (Number.isFinite(t)) return t;
  }
  return 0;
}

/**
 * GetStatisticForScreen - 获取大屏统计信息
 * 获取终端总数、在线数、内网设备数、音频数、图像数等统计信息
 */
export async function getStatisticForScreen(
  params?: GetStatisticForScreenParams
): Promise<GetStatisticForScreenResponse> {
  const requestBody: Record<string, string> = {};
  
  if (params?.startAt) {
    requestBody.startAt = formatTimestamp(params.startAt) || params.startAt;
  }
  if (params?.endAt) {
    requestBody.endAt = formatTimestamp(params.endAt) || params.endAt;
  }

  const response = await request<GetStatisticForScreenResponse>(
    '/gapi/statistic/v1/screen',
    {
      method: 'POST',
      body: JSON.stringify(requestBody),
    }
  );

  return unwrapResponseData(response);
}

/**
 * GetAgentCount - 获取终端数量
 * 获取终端总数和在线终端数量
 */
export async function getAgentCount(): Promise<GetAgentCountResponse> {
  const response = await request<GetAgentCountResponse>(
    '/gapi/agent/v1/agent/count',
    {
      method: 'GET',
    }
  );

  return unwrapResponseData(response);
}

/**
 * GetInnerNetDeviceCount - 获取内网设备数量
 * 获取指定 agent 所在内网下的设备数量
 */
export async function getInnerNetDeviceCount(
  params: GetInnerNetDeviceCountParams
): Promise<GetInnerNetDeviceCountResponse> {
  if (!params.agentId) {
    throw new Error('agentId 是必填参数');
  }

  const response = await request<GetInnerNetDeviceCountResponse>(
    '/gapi/agent/v1/innernet/device/count',
    {
      method: 'POST',
      body: JSON.stringify({ agentId: params.agentId }),
    }
  );

  return unwrapResponseData(response);
}

/**
 * GetAgentMicRecordCount - 获取音频数量
 * 获取指定 agent 的回传音频数量
 */
export async function getAgentMicRecordCount(
  params: GetAgentMicRecordCountParams
): Promise<GetAgentMicRecordCountResponse> {
  if (!params.agentId) {
    throw new Error('agentId 是必填参数');
  }

  const response = await request<GetAgentMicRecordCountResponse>(
    '/gapi/agent/v1/media/mic-record/count',
    {
      method: 'POST',
      body: JSON.stringify({ agentId: params.agentId }),
    }
  );

  return unwrapResponseData(response);
}

/**
 * GetAgentPhotoCount - 获取图像数量
 * 获取指定 agent 的回传图像数量
 */
export async function getAgentPhotoCount(
  params: GetAgentPhotoCountParams
): Promise<GetAgentPhotoCountResponse> {
  if (!params.agentId) {
    throw new Error('agentId 是必填参数');
  }

  const response = await request<GetAgentPhotoCountResponse>(
    '/gapi/agent/v1/media/photo/count',
    {
      method: 'POST',
      body: JSON.stringify({ agentId: params.agentId }),
    }
  );

  return unwrapResponseData(response);
}
