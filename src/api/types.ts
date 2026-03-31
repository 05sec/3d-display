export interface ApiResponse<T> {
  code?: number;
  message?: string;
  data?: T;
}

export interface GetStatisticForScreenParams {
  startAt?: string;
  endAt?: string;
}

export interface GetStatisticForScreenResponse {
  agentCount: number;
  onlineAgentCount: number;
  innerNetDeviceCount: number;
  micRecordCount: number;
  photoCount: number;
}

export interface GetAgentCountResponse {
  total: number;
  online: number;
}

export interface GetInnerNetDeviceCountParams {
  agentId: string;
}

export interface GetInnerNetDeviceCountResponse {
  count: number;
}

export interface GetAgentMicRecordCountParams {
  agentId: string;
}

export interface GetAgentMicRecordCountResponse {
  count: number;
}

export interface GetAgentPhotoCountParams {
  agentId: string;
}

export interface GetAgentPhotoCountResponse {
  count: number;
}
