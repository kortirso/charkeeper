import { batch, createEffect, createMemo, createResource, Match, Switch } from 'solid-js';

import { Button } from '../components';
import { useAppLocale, useAppState } from '../context';
import { localize, standalone } from '../helpers';
import { LoginForm } from './SessionLayout/LoginForm';
import { fetchUserInfoRequest } from './SessionLayout/api';

const TRANSLATION = {
  en: {
    loading: 'Loading…',
    failed: 'Could not load your profile.',
    retry: 'Try again',
    signIn: 'Use another account'
  },
  ru: {
    loading: 'Загрузка…',
    failed: 'Не удалось загрузить профиль.',
    retry: 'Попробовать снова',
    signIn: 'Войти в другой аккаунт'
  },
  es: {
    loading: 'Cargando…',
    failed: 'No se pudo cargar tu perfil.',
    retry: 'Reintentar',
    signIn: 'Usar otra cuenta'
  }
};

export const SessionLayout = (props) => {
  const [appState, { changeUserInfo, setAccessToken }] = useAppState();
  const [locale, { setLocale }] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [profile, { refetch }] = createResource(() => standalone && appState.accessToken, fetchUserInfoRequest);

  createEffect(() => {
    const user = profile();
    if (!user || profile.loading || !appState.accessToken) return;
    if (user.status === 401) return setAccessToken(null);
    if (!user.locale) return;

    batch(() => {
      setLocale(user.locale);
      changeUserInfo({
        username: user.username,
        isAdmin: user.admin,
        colorSchema: user.color_schema || 'light',
        providerLocales: user.provider_locales || {},
        ...(user.color_theme && { colorTheme: user.color_theme })
      });
    });
  });

  return (
    <Switch fallback={props.children}>
      <Match when={!appState.initialized || profile.loading}>
        <p class="loading" role="status">{i18n().loading}</p>
      </Match>
      <Match when={standalone && !appState.accessToken}>
        <LoginForm />
      </Match>
      <Match when={standalone && !profile()?.locale}>
        <div class="session-layout">
          <div class="session-panel">
            <p role="alert">{i18n().failed}</p>
            <Button onClick={() => refetch()}>{i18n().retry}</Button>
            <Button variant="secondary" onClick={() => setAccessToken(null)}>{i18n().signIn}</Button>
          </div>
        </div>
      </Match>
    </Switch>
  );
};
