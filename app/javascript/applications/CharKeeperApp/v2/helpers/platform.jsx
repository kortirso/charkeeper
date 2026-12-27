import { readFromCache } from './cache';

export const standalone = Boolean(window.__TAURI_INTERNALS__) || document.documentElement.hasAttribute('data-standalone');
export const platform = window.__TAURI_INTERNALS__ ? window.__TAURI__.os.platform() : 'web';

export const readHost = async () => {
  if (!standalone) return window.location.host;

  const host = await readFromCache('CharKeeperHost');
  return host === 'charkeeper.ru' ? host : 'charkeeper.org';
};
