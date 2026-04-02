const DEFAULT_YUYIN_BASE_URL = 'http://175.178.81.233:32051';
const DEFAULT_HOME_ASSISTANT_BASE_URL = 'http://175.178.81.233:8123';

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/** 语印（yuyin）平台 API */
function resolveYuyinBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_YUYIN_BASE_URL?.trim();
  const raw =
    fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_YUYIN_BASE_URL;
  return normalizeBaseUrl(raw);
}

/** Home Assistant */
function resolveHomeAssistantBaseUrl(): string {
  const fromEnv = import.meta.env.VITE_HOME_ASSISTANT_BASE_URL?.trim();
  const raw =
    fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_HOME_ASSISTANT_BASE_URL;
  return normalizeBaseUrl(raw);
}

/** 语印平台根地址（与 `API_CONFIG.baseUrl` 相同） */
export const YUYIN_BASE_URL = resolveYuyinBaseUrl();

/** Home Assistant 根地址（对接 HA API / 前端集成时使用） */
export const HOME_ASSISTANT_BASE_URL = resolveHomeAssistantBaseUrl();

/**
 * API 配置（语印平台）
 * 在 `.env.production` / `.env.development` 中设置 `VITE_YUYIN_BASE_URL`。
 */
export const API_CONFIG = {
  baseUrl: YUYIN_BASE_URL,
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJJbmZvIjp7IlVJRCI6IjAxS01URkYyMVlFMUZIWlNEUEYyQkFEU0VCIiwiSXNSZWZyZXNoVG9rZW4iOmZhbHNlLCJBZGRpdGlvbmFsRmVhdHVyZUxpc3QiOm51bGx9LCJleHAiOjE3NzUwMzMzNzgsImlhdCI6MTc3NDk0Njk3OCwiaXNzIjoieXV5aW4ifQ.0wQcYyVUnUMDqrJoCzCUtf6kaLYkWEmzE1Hu2oVdXEs',
  username: 'admin@example.com',
  password: '8chwmad5PdvzgZH5'
};

/**
 * 更新 API 配置
 */
export function updateApiConfig(baseUrl?: string, token?: string, username?: string, password?: string) {
  if (baseUrl) {
    API_CONFIG.baseUrl = baseUrl;
  }
  if (token) {
    API_CONFIG.token = token;
  }
  if (username) {
    API_CONFIG.username = username;
  }
  if (password) {
    API_CONFIG.password = password;
  }
}
