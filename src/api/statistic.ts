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
  ApiResponse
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
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_CONFIG.baseUrl}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_CONFIG.token}`,
      ...options.headers,
    },
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`请求失败: ${response.status} - ${JSON.stringify(data)}`);
  }

  return data;
}

function unwrapResponseData<T>(response: ApiResponse<T>): T {
  return (response.data ?? (response as unknown as T));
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
