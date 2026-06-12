export interface HomeAssistantState {
  entity_id?: string;
  state?: string;
  attributes?: Record<string, unknown>;
}

export interface HomeAssistantCamera {
  entityId: string;
  name: string;
  state: string;
  entityPicture: string | null;
  hasAccessToken: boolean;
}

function trimSlash(raw: string) {
  return raw.trim().replace(/\/+$/, '');
}

function encodeEntityId(entityId: string) {
  return entityId
    .split('.')
    .map((part) => encodeURIComponent(part))
    .join('.');
}

function isAbsoluteUrl(raw: string) {
  return /^https?:\/\//i.test(raw);
}

function buildUrl(baseUrl: string, pathOrUrl: string) {
  if (isAbsoluteUrl(baseUrl) || isAbsoluteUrl(pathOrUrl)) {
    return new URL(pathOrUrl, `${trimSlash(baseUrl)}/`);
  }
  const joined = `${trimSlash(baseUrl)}/${pathOrUrl.replace(/^\/+/, '')}`;
  return new URL(joined, 'http://local.invalid');
}

function formatUrl(url: URL, baseUrl: string, pathOrUrl: string) {
  if (isAbsoluteUrl(baseUrl) || isAbsoluteUrl(pathOrUrl)) {
    return url.toString();
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

function normalizeEntityPicture(entityPicture: unknown): string | null {
  if (typeof entityPicture !== 'string' || !entityPicture.trim()) {
    return null;
  }
  return entityPicture;
}

export function buildHomeAssistantCameraProxyUrl(
  baseUrl: string,
  entityId: string,
  time = Date.now(),
) {
  const url = new URL(
    `/api/camera_proxy/${encodeEntityId(entityId)}`,
    `${trimSlash(baseUrl)}/`,
  );
  url.searchParams.set('time', String(time));
  return url.toString();
}

export function buildHomeAssistantImageUrl(
  baseUrl: string,
  pathOrUrl: string,
  time = Date.now(),
) {
  const url = buildUrl(baseUrl, pathOrUrl);
  url.searchParams.set('time', String(time));
  return formatUrl(url, baseUrl, pathOrUrl);
}

export function buildHomeAssistantWebSocketUrl(baseUrl: string) {
  const url = new URL(`${trimSlash(baseUrl)}/`);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.pathname = '/api/websocket';
  url.search = '';
  return url.toString();
}

export function buildHomeAssistantHlsPlaylistUrl(baseUrl: string, pathOrUrl: string) {
  const url = buildUrl(baseUrl, pathOrUrl);
  return formatUrl(url, baseUrl, pathOrUrl);
}

export function isHomeAssistantCameraAvailable(camera: Pick<HomeAssistantCamera, 'state'>) {
  const state = camera.state.toLowerCase();
  return state !== 'unavailable' && state !== 'unknown';
}

export function normalizeHomeAssistantCameraStates(
  states: HomeAssistantState[],
): HomeAssistantCamera[] {
  return states
    .filter((item) => typeof item.entity_id === 'string' && item.entity_id.startsWith('camera.'))
    .map((item) => {
      const attributes = item.attributes ?? {};
      const friendlyName = attributes.friendly_name;
      const accessToken = attributes.access_token;
      return {
        entityId: item.entity_id!,
        name: typeof friendlyName === 'string' && friendlyName.trim()
          ? friendlyName
          : item.entity_id!,
        state: item.state ?? 'unknown',
        entityPicture: normalizeEntityPicture(attributes.entity_picture),
        hasAccessToken: typeof accessToken === 'string' && accessToken.length > 0,
      };
    });
}
