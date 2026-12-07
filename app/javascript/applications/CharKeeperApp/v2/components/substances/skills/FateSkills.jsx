import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add skill',
    approaches: 'Approaches',
    cancel: 'Cancel',
    edit: 'Edit',
    mode: 'Mode',
    ranks: {
      0: 'Mediocre',
      1: 'Average',
      2: 'Fair',
      3: 'Good',
      4: 'Great',
      5: 'Superb'
    },
    remove: 'Remove',
    save: 'Save',
    skills: 'Skills'
  },
  ru: {
    add: 'Добавить навык',
    approaches: 'Подходы',
    cancel: 'Отмена',
    edit: 'Изменить',
    mode: 'Режим',
    ranks: {
      0: 'Посредственный',
      1: 'Средний',
      2: 'Неплохой',
      3: 'Хороший',
      4: 'Отличный',
      5: 'Великолепный'
    },
    remove: 'Удалить',
    save: 'Сохранить',
    skills: 'Навыки'
  },
  es: {
    add: 'Añadir habilidad',
    approaches: 'Enfoques',
    cancel: 'Cancelar',
    edit: 'Editar',
    mode: 'Modo',
    ranks: {
      0: 'Mediocre',
      1: 'Normal',
      2: 'Aceptable',
      3: 'Bueno',
      4: 'Grande',
      5: 'Excelente'
    },
    remove: 'Eliminar',
    save: 'Guardar',
    skills: 'Habilidades'
  }
};

const randomSlug = () => `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';
const bonus = (value) => Number(value) >= 0 ? `+${value}` : value;

export const FateSkills = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [mode, setMode] = createSignal('core');
  const [skills, setSkills] = createSignal([]);
  const [approaches, setApproaches] = createSignal([]);
  const [additional, setAdditional] = createSignal({});
  const [newSkill, setNewSkill] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const activeItems = () => mode() === 'core' ? skills() : approaches();
  const activeSetter = () => mode() === 'core' ? setSkills : setApproaches;
  const groupedItems = createMemo(() => {
    const maximum = mode() === 'core' ? 5 : 3;

    return Array.from({ length: maximum + 1 }, (_, index) => maximum - index)
      .map((level) => ({
        level,
        items: activeItems()
          .filter((item) => Number(item.level) === level)
          .sort((a, b) => a.name.localeCompare(b.name, locale()))
      }))
      .filter((group) => group.items.length > 0);
  });
  const sortedApproaches = createMemo(() => approaches().slice().sort((a, b) => (
    Number(b.level) - Number(a.level) || a.name.localeCompare(b.name, locale())
  )));

  const reset = () => batch(() => {
    setMode(props.character.skills_system || 'core');
    setSkills((props.character.skills || []).map((item) => ({ ...item })));
    setApproaches((props.character.approaches || []).map((item) => ({ ...item })));
    setAdditional({ ...(props.character.additional_skills || {}) });
  });

  createEffect(() => { props.character.id; if (!editing()) reset(); });

  const updateRank = (slug, direction) => activeSetter()(activeItems().map((item) => (
    item.slug === slug ? { ...item, level: Math.min(Math.max(Number(item.level) + direction, 0), mode() === 'core' ? 5 : 3) } : item
  )));

  const addSkill = () => {
    const name = newSkill().trim();
    if (!name || mode() !== 'core') return;

    const slug = randomSlug();
    batch(() => {
      setSkills([...skills(), { slug, name, level: 0 }]);
      setAdditional({ ...additional(), [slug]: { name } });
      setNewSkill('');
    });
  };

  const removeSkill = (slug) => {
    const values = { ...additional() };
    delete values[slug];

    batch(() => {
      setSkills(skills().filter((item) => item.slug !== slug));
      setAdditional(values);
    });
  };

  const levelMap = (items) => items.reduce((result, item) => {
    if (item.level > 0) result[item.slug] = item.level;
    return result;
  }, {});

  const saveChanges = async () => {
    setPending(true);
    const result = await updateCharacterSkillsRequest(appState.accessToken, 'fate', props.character.id, {
      skills_system: mode(), selected_skills: levelMap(skills()), selected_approaches: levelMap(approaches()),
      additional_skills: additional()
    });
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          props.onSaved(result.character);
          setEditing(false);
        });
      }
    );
    setPending(false);
  };

  const openItemRoll = (item) => props.onOpenRoll({
    provider: 'fate',
    command: `/check skill "${item.name}"`,
    title: item.name,
    bonus: item.level
  });

  return (
    <section class="character-stat-section character-skills-section fate-skills-section">
      <div class="character-stat-heading">
        <div><h2>{mode() === 'core' ? i18n().skills : i18n().approaches}</h2></div>
        <Show
          when={editing()}
          fallback={<Button size="small" variant="ghost" onClick={() => setEditing(true)}>{i18n().edit}</Button>}
        >
          <div class="character-stat-edit-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={() => { reset(); setEditing(false); }}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={saveChanges}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
      <Show when={editing()}>
        <Select label={i18n().mode} options={{ core: i18n().skills, approaches: i18n().approaches }} selectedValue={mode()} onSelect={setMode} />
      </Show>
      <Show
        when={editing()}
        fallback={
          <Show
            when={mode() === 'core'}
            fallback={
              <div class="fate-approaches-row">
                <For each={sortedApproaches()}>
                  {(item) =>
                    <button type="button" onClick={() => openItemRoll(item)}>
                      <span>{item.name} {bonus(item.level)}</span>
                    </button>
                  }
                </For>
              </div>
            }
          >
            <div class="fate-skill-ladder">
              <For each={groupedItems()}>
                {(group) =>
                  <div class="fate-skill-rank-row">
                    <div class="fate-skill-rank-label">
                      <strong>{signed(group.level)}</strong>
                      <span>{i18n().ranks[group.level]}</span>
                    </div>
                    <div class="fate-skill-rank-items">
                      <For each={group.items}>
                        {(item) =>
                          <button type="button" onClick={() => openItemRoll(item)}>{item.name}</button>
                        }
                      </For>
                    </div>
                  </div>
                }
              </For>
            </div>
          </Show>
        }
      >
        <div class="character-skills-grid">
          <For each={activeItems().slice().sort((a, b) => a.name.localeCompare(b.name, locale()))}>
            {(item) =>
              <article class="character-skill" classList={{ 'character-skill-trained': item.level > 0 }}>
                <div class="character-skill-editor">
                  <span class="character-skill-name">{item.name}</span>
                  <div class="character-skill-rank-controls">
                    <button type="button" disabled={item.level === 0} onClick={() => updateRank(item.slug, -1)}>−</button>
                    <strong>{item.level}</strong>
                    <button type="button" disabled={item.level >= (mode() === 'core' ? 5 : 3)} onClick={() => updateRank(item.slug, 1)}>+</button>
                  </div>
                  <Show when={additional()[item.slug]}>
                    <Button size="small" variant="danger" onClick={() => removeSkill(item.slug)}>{i18n().remove}</Button>
                  </Show>
                </div>
              </article>
            }
          </For>
        </div>
      </Show>
      <Show when={editing() && mode() === 'core'}>
        <div class="character-skill-add"><Input value={newSkill()} onInput={setNewSkill} />
          <Button size="small" variant="secondary" onClick={addSkill}>{i18n().add}</Button>
        </div>
      </Show>
    </section>
  );
};
