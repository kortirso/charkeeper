import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { createWindowSize } from '@solid-primitives/resize-observer';

import { ContentLayout } from './ContentLayout';
import { LayoutNavButton, BackToListButton, Button } from '../components';
import { AuthenticationSettings, Avatar, Edit, LanguageSettings, List, MainSettings, Close } from '../assets';
import { useAppLocale, useAppState } from '../context';
import { localize, performResponse, readFromCache } from '../helpers';

import { DeleteProfileLayout } from './SettingsLayout/DeleteProfileLayout';
import { FeedbackLayout } from './SettingsLayout/FeedbackLayout';
import { LanguagesLayout } from './SettingsLayout/LanguagesLayout';
import { MainSettingsLayout } from './SettingsLayout/MainSettingsLayout';
import { NotificationsLayout } from './SettingsLayout/NotificationsLayout';
import { PasswordSettingsLayout } from './SettingsLayout/PasswordSettingsLayout';
import { ProfileLayout } from './SettingsLayout/ProfileLayout';
import { fetchUnreadNotificationsRequest, logoutRequest } from './SettingsLayout/api';

const SETTINGS = [
  { key: 'main', icon: MainSettings, component: MainSettingsLayout },
  { key: 'profile', icon: Avatar, component: ProfileLayout },
  { key: 'language', icon: LanguageSettings, component: LanguagesLayout },
  { key: 'password', icon: AuthenticationSettings, component: PasswordSettingsLayout },
  { key: 'notifications', icon: List, component: NotificationsLayout },
  { key: 'feedback', icon: Edit, component: FeedbackLayout },
  { key: 'deleteProfile', icon: Close, component: DeleteProfileLayout }
];

const TRANSLATION = {
  en: {
    titles: {
      main: 'Main settings',
      profile: 'Profile',
      language: 'Language settings',
      password: 'Authentication',
      notifications: 'Notifications',
      feedback: 'Feedback',
      deleteProfile: 'Delete profile'
    },
    descriptions: {
      main: 'Theme and colors',
      profile: 'Username',
      language: 'App language and game system translations',
      password: 'Password and linked accounts'
    },
    unread: 'Unread',
    server: 'Current server',
    logout: 'Sign out',
    community: 'Community and support',
    version: 'Version'
  },
  ru: {
    titles: {
      main: 'Основные настройки',
      profile: 'Профиль',
      language: 'Языковые настройки',
      password: 'Аутентификация',
      notifications: 'Уведомления',
      feedback: 'Обратная связь',
      deleteProfile: 'Удаление профиля'
    },
    descriptions: {
      main: 'Тема и цветовая схема',
      profile: 'Имя пользователя',
      language: 'Язык приложения и переводы игровых систем',
      password: 'Пароль и привязанные аккаунты'
    },
    unread: 'Непрочитанных',
    server: 'Текущий сервер',
    logout: 'Выйти',
    community: 'Сообщество и поддержка',
    version: 'Версия'
  },
  es: {
    titles: {
      main: 'Configuración principal',
      profile: 'Perfil',
      language: 'Configuración de idioma',
      password: 'Autenticación',
      notifications: 'Notificaciones',
      feedback: 'Comentarios',
      deleteProfile: 'Eliminar perfil'
    },
    descriptions: {
      main: 'Tema y colores',
      profile: 'Nombre de usuario',
      language: 'Idioma de la aplicación y traducciones de los sistemas de juego',
      password: 'Contraseña y cuentas vinculadas'
    },
    unread: 'Sin leer',
    server: 'Servidor actual',
    logout: 'Cerrar sesión',
    community: 'Comunidad y apoyo',
    version: 'Versión'
  }
};

const COMMUNITY_LINKS = {
  'Buy Me a Coffee': 'https://buymeacoffee.com/ilyabogdanov',
  Boosty: 'https://boosty.to/kortirso',
  Discord: 'https://discord.gg/CmT8RgyECQ',
  VK: 'https://vk.com/char_keeper',
  Telegram: 'https://t.me/charkeeper'
};

export const SettingsLayout = (props) => {
  const [activeTab, setActiveTab] = createSignal(undefined);
  const [host, setHost] = createSignal(undefined);
  const [signingOut, setSigningOut] = createSignal(false);

  const size = createWindowSize();
  const [locale] = useAppLocale();
  const [appState, { changeUnreadNotificationsCount, setAccessToken }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const activeSetting = createMemo(() => SETTINGS.find((item) => item.key === activeTab()));

  createEffect(() => {
    if (!window.__TAURI_INTERNALS__) return setHost(window.location.host);

    readFromCache('CharKeeperHost').then((value) => setHost(value || appState.rootHost));
  });

  createEffect(() => {
    if (appState.accessToken === undefined || appState.unreadNotificationsCount !== undefined) return;

    fetchUnreadNotificationsRequest(appState.accessToken).then((result) => {
      if (result.unread !== undefined && appState.unreadNotificationsCount === undefined) {
        changeUnreadNotificationsCount(result.unread);
      }
    });
  });

  const description = (key) => key === 'notifications' && appState.unreadNotificationsCount > 0
    ? `${i18n().unread} ${appState.unreadNotificationsCount}`
    : i18n().descriptions[key];

  const logout = async () => {
    if (signingOut()) return;

    setSigningOut(true);
    try {
      const result = await logoutRequest(appState.accessToken);
      performResponse(
        result,
        function() {
          setAccessToken(null);
          window.location.assign('/');
        }
      );
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <ContentLayout currentTab="settings" onChangeTab={props.onChangeTab}>
      <div id="content-body">
        <Show when={size.width >= 1280 || !activeTab()}>
          <div id="content-body-left">
            <For each={SETTINGS}>
              {(item) =>
                <LayoutNavButton
                  icon={item.icon}
                  title={i18n().titles[item.key]}
                  description={description(item.key)}
                  active={activeTab() === item.key}
                  onClick={() => setActiveTab(item.key)}
                />
              }
            </For>
            <footer class="settings-footer">
              <Show when={host()}><p>{i18n().server} · {host()}</p></Show>
              <p>{i18n().version} 0.5.19</p>
              <nav class="settings-links" aria-label={i18n().community}>
                <For each={Object.entries(COMMUNITY_LINKS)}>
                  {([name, url]) => <a href={url} target="_blank" rel="noopener noreferrer">{name}</a>}
                </For>
              </nav>
              <Show when={!window.Telegram?.WebApp}>
                <div><Button variant="secondary" disabled={signingOut()} onClick={logout}>{i18n().logout}</Button></div>
              </Show>
            </footer>
          </div>
        </Show>
        <Show when={size.width >= 1280 || activeTab()}>
          <div id="content-body-right" class="with-padding">
            <Show when={size.width < 1280}>
              <BackToListButton onClick={() => setActiveTab(undefined)} />
            </Show>
            <Dynamic component={activeSetting()?.component} />
          </div>
        </Show>
      </div>
    </ContentLayout>
  );
};
