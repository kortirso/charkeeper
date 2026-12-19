import { createMemo, createSignal, For, Show } from 'solid-js';

import { Button } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse } from '../../helpers';
import { removeIdentityRequest } from './api';

const TRANSLATION = {
  en: {
    connected: 'Linked accounts',
    available: 'Link an account',
    empty: 'No linked accounts.',
    remove: 'Unlink'
  },
  ru: {
    connected: 'Привязанные аккаунты',
    available: 'Привязать аккаунт',
    empty: 'Привязанных аккаунтов пока нет.',
    remove: 'Отвязать'
  },
  es: {
    connected: 'Cuentas vinculadas',
    available: 'Vincular una cuenta',
    empty: 'No hay cuentas vinculadas.',
    remove: 'Desvincular'
  }
};

const PROVIDERS = { google: 'Google', discord: 'Discord', yandex: 'Yandex', telegram: 'Telegram' };

export const Identities = () => {
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState, { changeUserInfo }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const linkedProviders = createMemo(() => (appState.identities || []).map((identity) => identity.provider));

  const links = createMemo(() => Object.entries(appState.oauthLinks || {}).filter(([provider, url]) => url && !linkedProviders().includes(provider)));

  const telegram = createMemo(() => {
    const credentials = appState.oauthCredentials?.telegram;
    if (credentials?.botName && credentials.redirectUrl && !linkedProviders().includes('telegram')) return credentials;
  });

  const remove = async (id) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await removeIdentityRequest(appState.accessToken, id);
      performResponse(
        result,
        function() {
          changeUserInfo({ identities: appState.identities.filter((identity) => identity.id !== id) });
        }
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Show when={appState.identities}>
      <section class="form-panel">
        <h2>{i18n().connected}</h2>
        <Show when={appState.identities.length} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <ul class="gapped-column">
            <For each={appState.identities}>
              {(identity) =>
                <li class="settings-identity">
                  <span>{PROVIDERS[identity.provider] || identity.provider} · {identity.uid}</span>
                  <Button size="small" variant="secondary" disabled={pending()} onClick={() => remove(identity.id)}>{i18n().remove}</Button>
                </li>
              }
            </For>
          </ul>
        </Show>
        <Show when={links().length || telegram()}>
          <h2>{i18n().available}</h2>
          <div class="settings-links">
            <For each={links()}>
              {([provider, url]) =>
                <a href={url}>{PROVIDERS[provider] || provider}</a>
              }
            </For>
            <Show when={telegram()} keyed>
              {(credentials) =>
                <script
                  async
                  src="https://telegram.org/js/telegram-widget.js?22"
                  data-telegram-login={credentials.botName}
                  data-size="medium"
                  data-userpic="false"
                  data-radius="0"
                  data-auth-url={credentials.redirectUrl}
                  data-request-access="write"
                />
              }
            </Show>
          </div>
        </Show>
      </section>
    </Show>
  );
};
