/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 语印（yuyin）平台 API 根地址，勿以 / 结尾 */
  readonly VITE_YUYIN_BASE_URL?: string;
  /** Home Assistant 根地址，勿以 / 结尾 */
  readonly VITE_HOME_ASSISTANT_BASE_URL?: string;
  /** 浏览器内访问 Home Assistant 的同源代理前缀 */
  readonly VITE_HOME_ASSISTANT_BROWSER_BASE_URL?: string;
  /** 浏览器内访问 Home Assistant WebSocket 的同源代理地址 */
  readonly VITE_HOME_ASSISTANT_BROWSER_WS_URL?: string;
  /** Home Assistant 长期访问令牌 */
  readonly VITE_HOME_ASSISTANT_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
