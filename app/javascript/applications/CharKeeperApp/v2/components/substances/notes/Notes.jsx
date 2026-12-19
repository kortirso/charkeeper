import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, DisclosureCard, Input, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { createNoteRequest, fetchNotesRequest, removeNoteRequest, updateNoteRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add note',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    empty: 'There are no notes yet.',
    markdown: 'Markdown is supported.',
    note: 'Note text',
    save: 'Save',
    title: 'Title'
  },
  ru: {
    add: 'Добавить заметку',
    cancel: 'Отмена',
    delete: 'Удалить',
    edit: 'Изменить',
    empty: 'Заметок пока нет.',
    markdown: 'Поддерживается Markdown.',
    note: 'Текст заметки',
    save: 'Сохранить',
    title: 'Заголовок'
  },
  es: {
    add: 'Añadir nota',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    edit: 'Editar',
    empty: 'Todavía no hay notas.',
    markdown: 'Se admite Markdown.',
    note: 'Texto de la nota',
    save: 'Guardar',
    title: 'Título'
  }
};

export const Notes = (props) => {
  const [notes, setNotes] = createSignal(undefined);
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [editing, setEditing] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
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
      if (result.notes) setNotes(result.notes);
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

    if (!form.title.trim() || saving()) return;

    const id = form.id;
    const payload = { title: form.title, value: form.value };
    setSaving(true);
    try {
      const result = id
        ? await updateNoteRequest(appState.accessToken, type(), noteableId(), id, payload)
        : await createNoteRequest(appState.accessToken, type(), noteableId(), payload);

      performResponse(
        result,
        () => {
          if (id) setNotes((current) => current.map((note) => note.id === id ? result.note : note));
          else setNotes((current) => [result.note, ...(current || [])]);
          closeForm();
        }
      );
    } finally {
      setSaving(false);
    }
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

  const isExpanded = (note) => expandedIds().includes(note.id);
  const toggleExpanded = (note) => setExpandedIds((current) => current.includes(note.id)
    ? current.filter((id) => id !== note.id)
    : [...current, note.id]);

  return (
    <section class="notes" aria-busy={loading()}>
      <Show
        when={!editing()}
        fallback={
          <form class="form-panel" onSubmit={(event) => save(event)}>
            <Input label={i18n().title} value={form.title} onInput={(value) => setForm('title', value)} required />
            <TextArea rows="9" label={i18n().note} hint={i18n().markdown} value={form.value} onInput={(value) => setForm('value', value)} />
            <div class="form-actions">
              <Button variant="ghost" disabled={saving()} onClick={closeForm}>{i18n().cancel}</Button>
              <Button type="submit" disabled={!form.title.trim() || saving()}>{i18n().save}</Button>
            </div>
          </form>
        }
      >
        <Button class="responsive-action" onClick={openNew} disabled={loading()}>{i18n().add}</Button>
        <Show when={!loading()} fallback={<div class="loading">…</div>}>
          <Show when={notes().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <div class="notes-list">
              <For each={notes()}>
                {(note) =>
                  <DisclosureCard
                    title={note.title}
                    expanded={isExpanded(note)}
                    editLabel={`${i18n().edit} «${note.title}»`}
                    deleteLabel={`${i18n().delete} «${note.title}»`}
                    onToggle={() => toggleExpanded(note)}
                    onEdit={() => openEdit(note)}
                    onDelete={() => remove(note.id)}
                  >
                    <div class="markdown-content" innerHTML={note.markdown_value} />{/* eslint-disable-line solid/no-innerhtml */}
                  </DisclosureCard>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
