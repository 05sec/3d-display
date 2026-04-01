import { API_CONFIG } from './config';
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
  RealtimePhotoListResponse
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
