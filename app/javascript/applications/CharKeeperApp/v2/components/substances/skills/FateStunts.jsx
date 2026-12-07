import { batch, createMemo, createSignal, For, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { ChevronDown } from '../../../assets';
import { Button, Input, Select, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add stunt',
    approaches: 'Approach',
    cancel: 'Cancel',
    collapse: 'Collapse stunt',
    delete: 'Delete',
    description: 'Description',
    edit: 'Edit',
    empty: 'There are no stunts yet.',
    expand: 'Expand stunt',
    markdownHelp: 'Markdown is supported in the description.',
    save: 'Save',
    skill: 'Skill',
    stunts: 'Stunts',
    title: 'Title'
  },
  ru: {
    add: 'Добавить трюк',
    approaches: 'Подход',
    cancel: 'Отмена',
    collapse: 'Свернуть трюк',
    delete: 'Удалить',
    description: 'Описание',
    edit: 'Изменить',
    empty: 'Трюков пока нет.',
    expand: 'Раскрыть трюк',
    markdownHelp: 'В описании можно использовать Markdown.',
    save: 'Сохранить',
    skill: 'Навык',
    stunts: 'Трюки',
    title: 'Название'
  },
  es: {
    add: 'Añadir truco',
    approaches: 'Enfoque',
    cancel: 'Cancelar',
    collapse: 'Contraer truco',
    delete: 'Eliminar',
    description: 'Descripción',
    edit: 'Editar',
    empty: 'Todavía no hay trucos.',
    expand: 'Expandir truco',
    markdownHelp: 'La descripción admite Markdown.',
    save: 'Guardar',
    skill: 'Habilidad',
    stunts: 'Trucos',
    title: 'Título'
  }
};

const emptyForm = () => ({ id: undefined, title: '', description: '', skill: null, approach: null });
const randomId = () => Math.floor(Math.random() * 1000000000);
const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';

export const FateStunts = (props) => {
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [editing, setEditing] = createSignal(false);
  const [pending, setPending] = createSignal(false);

  const [form, setForm] = createStore(emptyForm());

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const mode = () => props.character.skills_system || 'core';
  const stunts = () => props.character.stunts || [];
  const activeItems = () => mode() === 'core'
    ? props.character.skills || []
    : props.character.approaches || [];
  const visibleStunts = createMemo(() => stunts().filter((stunt) => (
    mode() === 'core' ? stunt.skill !== null : stunt.approach !== null
  )));
  const itemOptions = createMemo(() => activeItems().reduce((result, item) => ({
    ...result,
    [item.slug]: item.name
  }), {}));

  const isExpanded = (stunt) => expandedIds().includes(stunt.id);
  const toggleExpanded = (stunt) => setExpandedIds((current) => current.includes(stunt.id)
    ? current.filter((id) => id !== stunt.id)
    : [...current, stunt.id]);

  const closeForm = () => batch(() => {
    setEditing(false);
    setForm(emptyForm());
  });

  const openNew = () => batch(() => {
    setForm({
      ...emptyForm(),
      skill: mode() === 'core' ? '' : null,
      approach: mode() === 'core' ? null : ''
    });
    setEditing(true);
  });

  const openEdit = (stunt) => batch(() => {
    setForm({
      id: stunt.id,
      title: stunt.title,
      description: stunt.description,
      skill: stunt.skill,
      approach: stunt.approach
    });
    setEditing(true);
  });

  const persistStunts = async (values, onSuccess) => {
    if (pending()) return;

    setPending(true);
    const result = await updateCharacterSkillsRequest(
      appState.accessToken,
      'fate',
      props.character.id,
      { stunts: values }
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onSaved(result.character);
        onSuccess?.();
      }
    );
    setPending(false);
  };

  const saveStunt = () => {
    if (!form.title.trim() || !form.description.trim()) return;

    const stunt = {
      id: form.id || randomId(),
      title: form.title,
      description: form.description,
      skill: form.skill,
      approach: form.approach
    };
    const values = form.id
      ? stunts().map((item) => item.id === form.id ? stunt : item)
      : [...stunts(), stunt];

    persistStunts(values, closeForm);
  };

  const removeStunt = (stuntId) => persistStunts(stunts().filter((stunt) => stunt.id !== stuntId));

  const stuntLevel = (stunt) => {
    const slug = mode() === 'core' ? stunt.skill : stunt.approach;
    return Number(activeItems().find((item) => item.slug === slug)?.level || 0) + 2;
  };

  const openStuntRoll = (stunt) => props.onOpenRoll({
    provider: 'fate',
    command: `/check stunt "${stunt.title}"`,
    title: stunt.title,
    bonus: stuntLevel(stunt)
  });

  return (
    <section class="character-skill-group fate-stunts">
      <div class="character-stat-heading">
        <div><h2>{i18n().stunts}</h2></div>
        <Show when={!editing() && stunts().length < 5}>
          <Button size="small" variant="secondary" onClick={openNew}>{i18n().add}</Button>
        </Show>
      </div>
      <Show when={editing()}>
        <div class="feat-form">
          <Input label={i18n().title} value={form.title} onInput={(title) => setForm('title', title)} />
          <TextArea
            label={i18n().description}
            hint={i18n().markdownHelp}
            rows="6"
            value={form.description}
            onInput={(description) => setForm('description', description)}
          />
          <Select
            label={mode() === 'core' ? i18n().skill : i18n().approaches}
            options={itemOptions()}
            selectedValue={mode() === 'core' ? form.skill : form.approach}
            onSelect={(value) => setForm(mode() === 'core' ? 'skill' : 'approach', value)}
          />
          <div class="feat-form-actions">
            <Button variant="ghost" disabled={pending()} onClick={closeForm}>{i18n().cancel}</Button>
            <Button
              disabled={pending() || !form.title.trim() || !form.description.trim()}
              onClick={saveStunt}
            >
              {i18n().save}
            </Button>
          </div>
        </div>
      </Show>
      <Show when={visibleStunts().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
        <div class="feat-list">
          <For each={visibleStunts()}>
            {(stunt) =>
              <article class="feat-card fate-stunt-card" classList={{ expanded: isExpanded(stunt) }}>
                <div class="feat-heading">
                  <button type="button" class="fate-stunt-title" onClick={() => openStuntRoll(stunt)}>
                    <strong>{stunt.title} <span>{signed(stuntLevel(stunt))}</span></strong>
                  </button>
                  <div class="feat-actions">
                    <Button size="small" variant="ghost" onClick={() => openEdit(stunt)}>{i18n().edit}</Button>
                    <Button
                      size="small"
                      variant="danger"
                      disabled={pending()}
                      onClick={() => removeStunt(stunt.id)}
                    >
                      {i18n().delete}
                    </Button>
                    <button
                      type="button"
                      class="feat-chevron-button"
                      aria-label={isExpanded(stunt) ? i18n().collapse : i18n().expand}
                      aria-expanded={isExpanded(stunt)}
                      onClick={() => toggleExpanded(stunt)}
                    >
                      <ChevronDown class="disclosure-chevron" />
                    </button>
                  </div>
                </div>
                <Show when={isExpanded(stunt)}>
                  <div class="feat-content">
                    <p class="markdown-content" innerHTML={stunt.markdown || ''} />{/* eslint-disable-line solid/no-innerhtml */}
                  </div>
                </Show>
              </article>
            }
          </For>
        </div>
      </Show>
    </section>
  );
};
