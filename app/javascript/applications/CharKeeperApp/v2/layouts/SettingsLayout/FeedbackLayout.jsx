import { createMemo, createSignal, Show, batch } from 'solid-js';

import { Button, TextArea } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse } from '../../helpers';
import { createFeedbackRequest } from './api';

const TRANSLATION = {
  en: {
    feedback: 'Feedback',
    send: 'Send feedback',
    sent: 'Feedback sent.'
  },
  ru: {
    feedback: 'Обратная связь',
    send: 'Отправить отзыв',
    sent: 'Отзыв отправлен.'
  },
  es: {
    feedback: 'Comentarios',
    send: 'Enviar comentarios',
    sent: 'Comentarios enviados.'
  }
};

export const FeedbackLayout = () => {
  const [feedback, setFeedback] = createSignal('');
  const [saving, setSaving] = createSignal(false);
  const [status, setStatus] = createSignal(undefined);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const submit = async (event) => {
    event.preventDefault();
    if (!feedback().trim() || saving()) return;

    setSaving(true);
    setStatus(undefined);
    try {
      const result = await createFeedbackRequest(appState.accessToken, feedback().trim());
      performResponse(
        result,
        function() {
          batch(() => {
            setFeedback('');
            setStatus('sent');
          });
        }
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form class="main-setting-layout" onSubmit={submit}>
      <TextArea rows="8" label={i18n().feedback} value={feedback()} onInput={setFeedback} disabled={saving()} />
      <div><Button type="submit" disabled={!feedback().trim() || saving()}>{i18n().send}</Button></div>
      <Show when={status()}>
        <p role="status">{i18n()[status()]}</p>
      </Show>
    </form>
  );
};
