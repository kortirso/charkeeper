import { createContext, createEffect, onCleanup, onMount, useContext } from 'solid-js';
import { createStore } from 'solid-js/store';

import { platform, readFromCache, readHost, standalone, writeToCache } from '../helpers';

const AppStateContext = createContext();

const CHARKEEPER_ACCESS_TOKEN = 'CharKeeperAccessToken';
const COLOR_SCHEMA = 'ColorSchema';
const COLOR_THEME = 'ColorTheme';
const COLOR_SCHEMAS = ['light', 'dark'];

const normalizeColorSchema = (value) => COLOR_SCHEMAS.includes(value) ? value : 'light';

export const StateProvider = (props) => {
  const [appState, setAppState] = createStore({
    accessToken: props.accessToken, // eslint-disable-line solid/reactivity
    colorSchema: normalizeColorSchema(props.colorSchema), // eslint-disable-line solid/reactivity
    colorTheme: props.colorTheme || 'crimson', // eslint-disable-line solid/reactivity
    providerLocales: props.providerLocales || {}, // eslint-disable-line solid/reactivity
    isAdmin: props.isAdmin || false, // eslint-disable-line solid/reactivity
    username: props.username, // eslint-disable-line solid/reactivity
    unreadNotificationsCount: undefined,
    identities: props.identities, // eslint-disable-line solid/reactivity
    oauthLinks: props.oauthLinks, // eslint-disable-line solid/reactivity
    oauthCredentials: props.oauthCredentials, // eslint-disable-line solid/reactivity
    initialized: !standalone,
    rootHost: props.host || 'charkeeper.org' // eslint-disable-line solid/reactivity
  });

  onMount(async () => {
    if (!standalone) return;

    const [accessToken, colorSchema, colorTheme, rootHost] = await Promise.all([
      readFromCache(CHARKEEPER_ACCESS_TOKEN),
      readFromCache(COLOR_SCHEMA),
      readFromCache(COLOR_THEME),
      readHost()
    ]);

    setAppState({
      accessToken: accessToken || null,
      colorSchema: normalizeColorSchema(colorSchema),
      colorTheme: colorTheme || 'crimson',
      rootHost,
      initialized: true
    });
  });

  createEffect(() => {
    if (!standalone) return;

    document.body.dataset.colorMode = appState.colorSchema;
    if (platform !== 'android') return;

    const color = appState.colorSchema === 'dark' ? 'light' : 'dark';
    window.__TAURI__.core.invoke('plugin:m3|bar_color', { color }).catch(console.warn);
  });

  onMount(() => {
    if (platform !== 'android') return;

    const updateInsets = async () => {
      try {
        const insets = await window.__TAURI__.core.invoke('plugin:m3|insets');
        for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
          const value = insets[`adjustedInset${side}`];
          if (Number.isFinite(value)) document.body.style.setProperty(`--android-inset-${side.toLowerCase()}`, `${value}px`);
        }
      } catch (error) {
        console.warn(error);
      }
    };

    updateInsets();
    window.addEventListener('resize', updateInsets);
    onCleanup(() => window.removeEventListener('resize', updateInsets));
  });

  const store = [
    appState,
    {
      changeUserInfo(payload) {
        if (payload.colorSchema) writeToCache(COLOR_SCHEMA, payload.colorSchema);
        if (payload.colorTheme) writeToCache(COLOR_THEME, payload.colorTheme);
        setAppState(payload);
      },
      setAccessToken(value) {
        setAppState({ accessToken: value, unreadNotificationsCount: undefined });
        return writeToCache(CHARKEEPER_ACCESS_TOKEN, value);
      },
      changeUnreadNotificationsCount(value) {
        setAppState({ ...appState, unreadNotificationsCount: value });
      }
    }
  ];

  return (
    <AppStateContext.Provider value={store}>
      {props.children}
    </AppStateContext.Provider>
  );
}

export function useAppState() { return useContext(AppStateContext); }
