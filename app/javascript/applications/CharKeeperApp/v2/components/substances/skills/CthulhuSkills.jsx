import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, Input } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add skill',
    cancel: 'Cancel',
    edit: 'Edit',
    hide: 'Hide',
    improve: 'Successful check',
    remove: 'Remove',
    save: 'Save',
    show: 'Show',
    skills: 'Skills',
    start: 'Base value'
  },
  ru: {
    add: 'Добавить навык',
    cancel: 'Отмена',
    edit: 'Изменить',
    hide: 'Скрыть',
    improve: 'Успешная проверка',
    remove: 'Удалить',
    save: 'Сохранить',
    show: 'Показать',
    skills: 'Навыки',
    start: 'Базовое значение'
  },
  es: {
    add: 'Añadir habilidad',
    cancel: 'Cancelar',
    edit: 'Editar',
    hide: 'Ocultar',
    improve: 'Prueba exitosa',
    remove: 'Eliminar',
    save: 'Guardar',
    show: 'Mostrar',
    skills: 'Habilidades',
    start: 'Valor base'
  }
};

const randomSlug = () => `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

export const CthulhuSkills = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [skills, setSkills] = createSignal([]);
  const [levels, setLevels] = createSignal({});
  const [improved, setImproved] = createSignal([]);
  const [hidden, setHidden] = createSignal([]);
  const [additional, setAdditional] = createSignal({});
  const [newName, setNewName] = createSignal('');
  const [newStart, setNewStart] = createSignal(1);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const reset = () => batch(() => {
    setSkills((props.character.skills || []).map((item) => ({ ...item })));
    setLevels({ ...(props.character.selected_skills || {}) });
    setImproved([...(props.character.improved_skills || [])]);
    setHidden([...(props.character.hidden_skills || [])]);
    setAdditional({ ...(props.character.additional_skills || {}) });
  });

  createEffect(() => { props.character.id; if (!editing()) reset(); });

  const valueFor = (skill) => Number(levels()[skill.slug] ?? skill.level ?? skill.start ?? 0);
  const setValue = (slug, value) => setLevels({ ...levels(), [slug]: Math.min(Math.max(Number(value) || 0, 0), 100) });
  const toggleArray = (values, setter, slug) => setter(values().includes(slug) ? values().filter((item) => item !== slug) : [...values(), slug]);

  const addSkill = () => {
    const name = newName().trim();
    const start = Math.min(Math.max(Number(newStart()) || 1, 1), 100);
    if (!name) return;

    const slug = randomSlug();
    batch(() => {
      setSkills([...skills(), { slug, name, start, level: start }]);
      setAdditional({ ...additional(), [slug]: { name, start } });
      setNewName('');
      setNewStart(1);
    });
  };

  const removeSkill = (slug) => {
    const nextLevels = { ...levels() };
    const nextAdditional = { ...additional() };
    delete nextLevels[slug];
    delete nextAdditional[slug];

    batch(() => {
      setSkills(skills().filter((skill) => skill.slug !== slug));
      setLevels(nextLevels);
      setImproved(improved().filter((item) => item !== slug));
      setHidden(hidden().filter((item) => item !== slug));
      setAdditional(nextAdditional);
    });
  };

  const saveChanges = async () => {
    setPending(true);
    const result = await updateCharacterSkillsRequest(appState.accessToken, 'cthulhu7', props.character.id, {
      selected_skills: levels(), improved_skills: improved(), hidden_skills: hidden(), additional_skills: additional()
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

  return (
    <section class="character-stat-section character-skills-section">
      <div class="character-stat-heading">
        <div><h2>{i18n().skills}</h2></div>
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
      <div class="character-skills-grid">
        <For each={skills().filter((skill) => editing() || !hidden().includes(skill.slug)).sort((a, b) => a.name.localeCompare(b.name))}>
          {(skill) =>
            <article class="character-skill" classList={{ 'character-skill-trained': improved().includes(skill.slug), 'character-skill-hidden': hidden().includes(skill.slug) }}>
              <Show
                when={editing()}
                fallback={
                  <button type="button" class="character-skill-roll" onClick={() => props.onOpenRoll({ provider: 'cthulhu7', command: `/check skill "${skill.slug}"`, title: skill.name, dc: valueFor(skill) })}>
                    <span class="character-skill-name">{skill.name}</span>
                    <strong>{valueFor(skill)}</strong>
                    <small>{Math.trunc(valueFor(skill) / 2)} / {Math.trunc(valueFor(skill) / 5)}</small>
                  </button>
                }
              >
                <div class="character-cthulhu-skill-editor">
                  <Checkbox label={i18n().improve} checked={improved().includes(skill.slug)} onChange={() => toggleArray(improved, setImproved, skill.slug)} />
                  <span class="character-skill-name">{skill.name}</span>
                  <Input type="number" inputmode="numeric" min="0" max="100" value={valueFor(skill)} onInput={(value) => setValue(skill.slug, value)} />
                  <Button size="small" variant="ghost" onClick={() => toggleArray(hidden, setHidden, skill.slug)}>{hidden().includes(skill.slug) ? i18n().show : i18n().hide}</Button>
                  <Show when={additional()[skill.slug]}>
                    <Button size="small" variant="danger" onClick={() => removeSkill(skill.slug)}>{i18n().remove}</Button>
                  </Show>
                </div>
              </Show>
            </article>
          }
        </For>
      </div>
      <Show when={editing()}>
        <div class="character-skill-add">
          <Input value={newName()} onInput={setNewName} />
          <Input type="number" inputmode="numeric" min="1" max="100" label={i18n().start} value={newStart()} onInput={setNewStart} />
          <Button size="small" variant="secondary" onClick={addSkill}>{i18n().add}</Button>
        </div>
      </Show>
    </section>
  );
};
