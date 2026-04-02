/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 语印（yuyin）平台 API 根地址，勿以 / 结尾 */
  readonly VITE_YUYIN_BASE_URL?: string;
  /** Home Assistant 根地址，勿以 / 结尾 */
  readonly VITE_HOME_ASSISTANT_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
