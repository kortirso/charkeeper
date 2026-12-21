import { createMemo, createSignal, Show, batch } from 'solid-js';

import { Button, Input } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse, readFromCache, writeToCache } from '../../helpers';
import { updateUserRequest } from './api';

const TRANSLATION = {
  en: {
    username: 'Username',
    save: 'Save',
    saved: 'Profile updated.'
  },
  ru: {
    username: 'Имя пользователя',
    save: 'Сохранить',
    saved: 'Профиль обновлён.'
  },
  es: {
    username: 'Nombre de usuario',
    save: 'Guardar',
    saved: 'Perfil actualizado.'
  }
};

export const ProfileLayout = () => {
  const [username, setUsername] = createSignal(undefined);
  const [saving, setSaving] = createSignal(false);
  const [status, setStatus] = createSignal(undefined);

  const [locale] = useAppLocale();
  const [appState, { changeUserInfo }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const canSave = () => !saving() && username()?.trim() && username().trim() !== appState.username;

  const changeUsername = (value) => {
    setUsername(value);
    setStatus(undefined);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!canSave()) return;

    const value = username().trim();
    setSaving(true);
    try {
      const result = await updateUserRequest(appState.accessToken, { username: value });
      performResponse(
        result,
        function() {
          batch(() => {
            setUsername(undefined);
            setStatus('saved');
          });
          changeUserInfo({ username: value });
          readFromCache('UserCredentials').then((cachedCredentials) => {
            if (!cachedCredentials) return;

            try {
              const credentials = JSON.parse(cachedCredentials);
              writeToCache('UserCredentials', JSON.stringify({ ...credentials, username: value }));
            } catch {
              writeToCache('UserCredentials', null);
            }
          });
        }
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form class="main-setting-layout" onSubmit={save}>
      <Input
        label={i18n().username}
        value={username() ?? appState.username ?? ''}
        onInput={changeUsername}
        disabled={saving()}
        maxlength={50}
        required
      />
      <div><Button type="submit" disabled={!canSave()}>{i18n().save}</Button></div>
      <Show when={status()}>
        <p role="status">{i18n()[status()]}</p>
      </Show>
    </form>
  );
};
