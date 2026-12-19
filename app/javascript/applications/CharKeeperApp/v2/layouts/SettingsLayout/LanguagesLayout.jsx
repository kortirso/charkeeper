import { createMemo, createSignal, For, Show } from 'solid-js';

import { Select } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse } from '../../helpers';
import { SYSTEM_NAMES } from '../../data/systems';

import { updateUserRequest } from './api';

const TRANSLATION = {
  en: {
    localeValue: 'App language',
    alternatives: 'Game system translations'
  },
  ru: {
    localeValue: 'Язык приложения',
    alternatives: 'Переводы игровых систем'
  },
  es: {
    localeValue: 'Idioma de la aplicación',
    alternatives: 'Traducciones de los sistemas de juego'
  }
};
const LANGUAGES = { en: 'English', ru: 'Русский', es: 'Español' };
const RUSSIAN_TRANSLATIONS = {
  dnd2024: {
    ru: 'Стандартный',
    'ru-AG': 'Adventure Guys (adventureguys.club)'
  },
  daggerheart: {
    ru: 'Стандартный (daggerheart.su)',
    'ru-DHM': 'Modno (dagger-heart.ru)'
  }
};

export const LanguagesLayout = () => {
  const [saving, setSaving] = createSignal(false);

  const [locale, { setLocale }] = useAppLocale();
  const [appState, { changeUserInfo }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const updateLanguage = (value) => updateProfile({ locale: value }, () => setLocale(value));

  const updateProviderLanguage = (provider, value) => {
    const providerLocales = { ...appState.providerLocales, [provider]: value };
    return updateProfile({ provider_locales: providerLocales }, () => changeUserInfo({ providerLocales }));
  };

  const updateProfile = async (payload, successCallback) => {
    if (saving()) return;

    setSaving(true);
    try {
      const result = await updateUserRequest(appState.accessToken, payload);
      performResponse(result, successCallback);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="main-setting-layout">
      <Select label={i18n().localeValue} options={LANGUAGES} onSelect={updateLanguage} value={locale()} disabled={saving()} />
      <Show when={locale() === 'ru'}>
        <fieldset class="main-setting-layout">
          <legend>{i18n().alternatives}</legend>
          <For each={Object.entries(RUSSIAN_TRANSLATIONS)}>
            {([provider, options]) =>
              <Select
                label={SYSTEM_NAMES[provider]}
                options={options}
                value={appState.providerLocales[provider] || 'ru'}
                onSelect={(value) => updateProviderLanguage(provider, value)}
                disabled={saving()}
              />
            }
          </For>
        </fieldset>
      </Show>
    </div>
  );
};
