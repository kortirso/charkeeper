import { createMemo, createSignal } from 'solid-js';

import { Button, createSheet } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse, standalone, writeToCache } from '../../helpers';
import { removeProfileRequest } from './api';

const TRANSLATION = {
  en: {
    delete: 'Delete profile',
    confirmation: 'Permanently delete your profile and all its data?',
    cancel: 'Cancel'
  },
  ru: {
    delete: 'Удалить профиль',
    confirmation: 'Удалить профиль и все его данные без возможности восстановления?',
    cancel: 'Отмена'
  },
  es: {
    delete: 'Eliminar perfil',
    confirmation: '¿Eliminar permanentemente tu perfil y todos sus datos?',
    cancel: 'Cancelar'
  }
};

export const DeleteProfileLayout = () => {
  const [pending, setPending] = createSignal(false);

  const { Sheet, openSheet, closeSheet } = createSheet();
  const [locale] = useAppLocale();
  const [appState, { setAccessToken }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const remove = async () => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await removeProfileRequest(appState.accessToken);
      performResponse(
        result,
        function() {
          writeToCache('UserCredentials', null);
          setAccessToken(null);
          if (!standalone) window.location.assign('/');
        }
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <Button variant="danger" onClick={openSheet}>{i18n().delete}</Button>
      <Sheet title={i18n().delete}>
        <div class="gapped-column">
          <p>{i18n().confirmation}</p>
          <div class="form-actions">
            <Button variant="secondary" onClick={closeSheet}>{i18n().cancel}</Button>
            <Button variant="danger" disabled={pending()} onClick={remove}>{i18n().delete}</Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
};
