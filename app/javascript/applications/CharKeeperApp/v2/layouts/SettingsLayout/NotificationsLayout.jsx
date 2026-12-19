import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { DisclosureCard } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize } from '../../helpers';
import { fetchNotificationsRequest } from './api';

const TRANSLATION = {
  en: {
    empty: 'There are no notifications yet.'
  },
  ru: {
    empty: 'Уведомлений пока нет.'
  },
  es: {
    empty: 'Todavía no hay notificaciones.'
  }
};

export const NotificationsLayout = () => {
  const [notifications, setNotifications] = createSignal(undefined);

  const [locale] = useAppLocale();
  const [appState, { changeUnreadNotificationsCount }] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  createEffect(() => {
    fetchNotificationsRequest(appState.accessToken).then((result) => {
      if (result.notifications) {
        setNotifications(result.notifications);
        changeUnreadNotificationsCount(0);
      }
    });
  });

  return (
    <section class="gapped-column">
      <Show when={notifications()} fallback={<div class="loading">…</div>}>
        <Show when={notifications().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <For each={notifications()}>
            {(notification) => {
              const [expanded, setExpanded] = createSignal(!notification.read);
              return (
                <DisclosureCard title={notification.title} expanded={expanded()} onToggle={() => setExpanded(!expanded())}>
                  <time class="notification-date">{notification.created_at}</time>
                  <p class="notification-text">{notification.value}</p>
                </DisclosureCard>
              );
            }}
          </For>
        </Show>
      </Show>
    </section>
  );
};
