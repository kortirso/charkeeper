import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Input, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { createNoteRequest, fetchNotesRequest, removeNoteRequest, updateNoteRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add note',
    cancel: 'Cancel',
    delete: 'Delete',
    empty: 'There are no notes yet.',
    loadError: 'Could not load notes.',
    markdown: 'Markdown is supported.',
    note: 'Note text',
    save: 'Save',
    title: 'Title'
  },
  ru: {
    add: 'Добавить заметку',
    cancel: 'Отмена',
    delete: 'Удалить',
    empty: 'Заметок пока нет.',
    loadError: 'Не удалось загрузить заметки.',
    markdown: 'Поддерживается Markdown.',
    note: 'Текст заметки',
    save: 'Сохранить',
    title: 'Заголовок'
  },
  es: {
    add: 'Añadir nota',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    empty: 'Todavía no hay notas.',
    loadError: 'No se pudieron cargar las notas.',
    markdown: 'Se admite Markdown.',
    note: 'Texto de la nota',
    save: 'Guardar',
    title: 'Título'
  }
};

export const Notes = (props) => {
  const [notes, setNotes] = createSignal(undefined);
  const [editing, setEditing] = createSignal(false);
  const [form, setForm] = createStore({ id: undefined, title: '', value: '' });

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const type = () => props.type || 'characters';
  const noteableId = () => props.noteableId || props.character?.id;
  const loading = createMemo(() => notes() === undefined);

  createEffect(() => {
    if (notes()) return;

    fetchNotesRequest(appState.accessToken, type(), noteableId()).then((result) => {
      if (result.notes) setNotes(result.notes)
    });
  });

  const openNew = () => batch(() => {
    setForm({ id: undefined, title: '', value: '' });
    setEditing(true);
  });

  const openEdit = (note) => batch(() => {
    setForm({ id: note.id, title: note.title, value: note.value });
    setEditing(true);
  });

  const closeForm = () => batch(() => {
    setEditing(false);
    setForm({ id: undefined, title: '', value: '' });
  });

  const save = async (event) => {
    event.preventDefault()

    if (!form.title.trim()) return;

    const payload = { title: form.title, value: form.value };
    const result = form.id
      ? await updateNoteRequest(appState.accessToken, type(), noteableId(), form.id, payload)
      : await createNoteRequest(appState.accessToken, type(), noteableId(), payload);

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        if (form.id) setNotes((current) => current.map((note) => note.id === form.id ? result.note : note))
        else setNotes((current) => [result.note, ...current]);
      }
    );

    closeForm();
  };

  const remove = async (noteId) => {
    const result = await removeNoteRequest(appState.accessToken, type(), noteableId(), noteId);
    performResponse(
      result,
      function() {
        setNotes((current) => current.filter((note) => note.id !== noteId));
      }
    );
  };

  return (
    <section class="notes" aria-busy={loading()}>
      <Show
        when={!editing()}
        fallback={
          <form class="note-form" onSubmit={(event) => save(event)}>
            <Input label={i18n().title} value={form.title} onInput={(value) => setForm('title', value)} required />
            <TextArea rows="9" label={i18n().note} hint={i18n().markdown} value={form.value} onInput={(value) => setForm('value', value)} />
            <div class="form-actions">
              <Button variant="ghost" onClick={closeForm}>{i18n().cancel}</Button>
              <Button disabled={!form.title.trim()} onClick={save}>{i18n().save}</Button>
            </div>
          </form>
        }
      >
        <Button class="notes-add" onClick={openNew}>{i18n().add}</Button>
        <Show when={!loading()} fallback={<div class="loading">…</div>}>
          <Show when={notes().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <div class="notes-list">
              <For each={notes()}>
                {(note) =>
                  <article class="note-card">
                    <div class="note-card-header">
                      <button type="button" class="note-title" onClick={() => openEdit(note)}>{note.title}</button>
                      <Button size="small" variant="ghost" onClick={() => remove(note.id)}>{i18n().delete}</Button>
                    </div>
                    <div class="markdown-content" innerHTML={note.markdown_value} />{/* eslint-disable-line solid/no-innerhtml */}
                  </article>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
