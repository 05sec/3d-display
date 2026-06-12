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

/** 浏览器内访问 HA 的 API 根地址，默认直接指向 HA。 */
export const HOME_ASSISTANT_BROWSER_BASE_URL =
  import.meta.env.VITE_HOME_ASSISTANT_BROWSER_BASE_URL?.trim() || HOME_ASSISTANT_BASE_URL;

/** 浏览器内访问 HA WebSocket 的地址，默认由 HA 根地址推导。 */
export const HOME_ASSISTANT_BROWSER_WS_URL =
  import.meta.env.VITE_HOME_ASSISTANT_BROWSER_WS_URL?.trim() || '';

/** Home Assistant 长期访问令牌。内网固定大屏部署时由本地 `.env.local` 注入。 */
export const HOME_ASSISTANT_TOKEN = import.meta.env.VITE_HOME_ASSISTANT_TOKEN?.trim() ?? '';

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
