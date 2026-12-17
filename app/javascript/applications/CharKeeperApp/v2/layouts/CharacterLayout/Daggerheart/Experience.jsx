import { batch, createMemo, createSignal, For, Show } from 'solid-js';

import { Close, Edit as Setting } from '../../../assets';
import { Button, Input, SectionHeading } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    add: 'Add Experience',
    cancel: 'Cancel',
    create: 'Add',
    decrease: 'Decrease bonus',
    delete: 'Delete',
    edit: 'Rename',
    empty: 'No Experiences yet.',
    increase: 'Increase bonus',
    name: 'Experience name',
    save: 'Save',
    title: 'Experience'
  },
  ru: {
    add: 'Добавить опыт',
    cancel: 'Отмена',
    create: 'Добавить',
    decrease: 'Уменьшить бонус',
    delete: 'Удалить',
    edit: 'Переименовать',
    empty: 'Опытов пока нет.',
    increase: 'Увеличить бонус',
    name: 'Название опыта',
    save: 'Сохранить',
    title: 'Опытность'
  },
  es: {
    add: 'Añadir Experiencia',
    cancel: 'Cancelar',
    create: 'Añadir',
    decrease: 'Reducir bonificador',
    delete: 'Eliminar',
    edit: 'Renombrar',
    empty: 'Todavía no hay Experiencias.',
    increase: 'Aumentar bonificador',
    name: 'Nombre de la Experiencia',
    save: 'Guardar',
    title: 'Experiencia'
  }
};

export const DaggerheartExperience = (props) => {
  const [editingId, setEditingId] = createSignal();
  const [name, setName] = createSignal('');

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const object = () => props.object || props.character;
  const experience = () => object().experience || [];

  const closeForm = () => batch(() => {
    setEditingId();
    setName('');
  });

  const openNew = () => batch(() => {
    setEditingId('new');
    setName('');
  });

  const openEdit = (item) => batch(() => {
    setEditingId(item.id);
    setName(item.exp_name);
  });

  const updateExperience = async (items, onSuccess) => {
    if (props.onUpdate) {
      const updated = await props.onUpdate(items);
      if (updated) onSuccess?.();
      return;
    }

    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      'daggerheart',
      object().id,
      { experience: items }
    );

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSuccess?.();
      }
    );
  };

  const nextId = () => experience().reduce((maximum, item) => Math.max(maximum, item.id), 0) + 1;

  const save = (event) => {
    event.preventDefault();

    const expName = name().trim();
    if (!expName) return;

    const items = editingId() === 'new'
      ? [...experience(), { id: nextId(), exp_name: expName, exp_level: 2 }]
      : experience().map((item) => item.id === editingId() ? { ...item, exp_name: expName } : item);

    updateExperience(items, closeForm);
  };

  const changeBonus = (item, amount) => {
    const expLevel = item.exp_level + amount;
    if (expLevel < 0) return;

    updateExperience(experience().map((current) => current.id === item.id
      ? { ...current, exp_level: expLevel }
      : current));
  };

  const remove = (item) => updateExperience(experience().filter((current) => current.id !== item.id));

  return (
    <section class="daggerheart-experience">
      <SectionHeading title={i18n().title} variant="stat">
        <Show when={!editingId()}>
          <Button size="small" variant="secondary" onClick={openNew}>{i18n().add}</Button>
        </Show>
      </SectionHeading>
      <Show when={editingId()}>
        <form class="inset-panel" onSubmit={save}>
          <Input
            autofocus
            label={i18n().name}
            maxlength="50"
            value={name()}
            onInput={setName}
            required
          />
          <div class="form-actions">
            <Button size="small" variant="ghost" onClick={closeForm}>{i18n().cancel}</Button>
            <Button size="small" disabled={!name().trim()} onClick={save}>
              {editingId() === 'new' ? i18n().create : i18n().save}
            </Button>
          </div>
        </form>
      </Show>
      <Show when={experience().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
        <div class="daggerheart-experience-list">
          <For each={experience()}>
            {(item) =>
              <article class="daggerheart-experience-item">
                <strong>{item.exp_name}</strong>
                <div class="daggerheart-experience-controls">
                  <div class="daggerheart-experience-bonus">
                    <button
                      type="button"
                      class="stepper-button"
                      aria-label={`${i18n().decrease}: ${item.exp_name}`}
                      disabled={item.exp_level === 0}
                      onClick={() => changeBonus(item, -1)}
                    >−</button>
                    <span>{item.exp_level >= 0 ? '+' : ''}{item.exp_level}</span>
                    <button
                      type="button"
                      class="stepper-button"
                      aria-label={`${i18n().increase}: ${item.exp_name}`}
                      onClick={() => changeBonus(item, 1)}
                    >+</button>
                  </div>
                  <div class="daggerheart-experience-actions">
                    <button
                      type="button"
                      aria-label={`${i18n().edit}: ${item.exp_name}`}
                      title={i18n().edit}
                      onClick={() => openEdit(item)}
                    ><Setting size={16} /></button>
                    <button
                      type="button"
                      class="daggerheart-experience-delete"
                      aria-label={`${i18n().delete}: ${item.exp_name}`}
                      title={i18n().delete}
                      onClick={() => remove(item)}
                    ><Close size={20} /></button>
                  </div>
                </div>
              </article>
            }
          </For>
        </div>
      </Show>
    </section>
  );
};
