import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';
import { Key } from '@solid-primitives/keyed';

import { Button, Input, Select, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add skill',
    addStunt: 'Add stunt',
    approaches: 'Approaches',
    cancel: 'Cancel',
    description: 'Description',
    edit: 'Edit',
    mode: 'Mode',
    remove: 'Remove',
    save: 'Save',
    skill: 'Skill',
    skills: 'Skills',
    stunts: 'Stunts',
    title: 'Title'
  },
  ru: {
    add: 'Добавить навык',
    addStunt: 'Добавить трюк',
    approaches: 'Подходы',
    cancel: 'Отмена',
    description: 'Описание',
    edit: 'Изменить',
    mode: 'Режим',
    remove: 'Удалить',
    save: 'Сохранить',
    skill: 'Навык',
    skills: 'Навыки',
    stunts: 'Трюки',
    title: 'Название'
  },
  es: {
    add: 'Añadir habilidad',
    addStunt: 'Añadir truco',
    approaches: 'Enfoques',
    cancel: 'Cancelar',
    description: 'Descripción',
    edit: 'Editar',
    mode: 'Modo',
    remove: 'Eliminar',
    save: 'Guardar',
    skill: 'Habilidad',
    skills: 'Habilidades',
    stunts: 'Trucos',
    title: 'Título'
  }
};

const randomSlug = () => `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
const randomId = () => Math.floor(Math.random() * 1000000000);
const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';

export const FateSkills = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [mode, setMode] = createSignal('core');
  const [skills, setSkills] = createSignal([]);
  const [approaches, setApproaches] = createSignal([]);
  const [additional, setAdditional] = createSignal({});
  const [stunts, setStunts] = createSignal([]);
  const [newSkill, setNewSkill] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const activeItems = () => mode() === 'core' ? skills() : approaches();
  const activeSetter = () => mode() === 'core' ? setSkills : setApproaches;

  const reset = () => batch(() => {
    setMode(props.character.skills_system || 'core');
    setSkills((props.character.skills || []).map((item) => ({ ...item })));
    setApproaches((props.character.approaches || []).map((item) => ({ ...item })));
    setAdditional({ ...(props.character.additional_skills || {}) });
    setStunts((props.character.stunts || []).map((item) => ({ ...item })));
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

  const addStunt = () => setStunts([...stunts(), {
    id: randomId(), title: '', description: '', skill: mode() === 'core' ? '' : null, approach: mode() === 'core' ? null : ''
  }]);

  const removeSkill = (slug) => {
    const values = { ...additional() };
    delete values[slug];

    batch(() => {
      setSkills(skills().filter((item) => item.slug !== slug));
      setAdditional(values);
      setStunts(stunts().map((item) => item.skill === slug ? { ...item, skill: '' } : item));
    });
  };

  const changeStunt = (id, field, value) => setStunts(stunts().map((item) => item.id === id ? { ...item, [field]: value } : item));

  const levelMap = (items) => items.reduce((result, item) => {
    if (item.level > 0) result[item.slug] = item.level;
    return result;
  }, {});

  const saveChanges = async () => {
    setPending(true);
    const result = await updateCharacterSkillsRequest(appState.accessToken, 'fate', props.character.id, {
      skills_system: mode(), selected_skills: levelMap(skills()), selected_approaches: levelMap(approaches()),
      additional_skills: additional(), stunts: stunts().filter((item) => item.title.trim() && item.description.trim()).slice(0, 5)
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

  const itemOptions = () => activeItems().reduce((result, item) => ({ ...result, [item.slug]: item.name }), {});
  const stuntLevel = (stunt) => {
    const slug = mode() === 'core' ? stunt.skill : stunt.approach;
    return Number(activeItems().find((item) => item.slug === slug)?.level || 0) + 2;
  };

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
      <div class="character-skills-grid">
        <For each={activeItems().slice().sort((a, b) => b.level - a.level)}>
          {(item) =>
            <article class="character-skill" classList={{ 'character-skill-trained': item.level > 0 }}>
              <Show
                when={editing()}
                fallback={
                  <button type="button" class="character-skill-roll" onClick={() => props.onOpenRoll({ provider: 'fate', command: `/check skill "${item.name}"`, title: item.name, bonus: item.level })}><span class="character-skill-rank">{item.level}</span><span class="character-skill-name">{item.name}</span><strong>{signed(item.level)}</strong></button>
                }
              >
                <div class="character-skill-editor"><span class="character-skill-name">{item.name}</span><div class="character-skill-rank-controls"><button type="button" disabled={item.level === 0} onClick={() => updateRank(item.slug, -1)}>−</button><strong>{item.level}</strong><button type="button" disabled={item.level >= (mode() === 'core' ? 5 : 3)} onClick={() => updateRank(item.slug, 1)}>+</button></div><Show when={additional()[item.slug]}><Button size="small" variant="danger" onClick={() => removeSkill(item.slug)}>{i18n().remove}</Button></Show></div>
              </Show>
            </article>
          }
        </For>
      </div>
      <Show when={editing() && mode() === 'core'}>
        <div class="character-skill-add"><Input value={newSkill()} onInput={setNewSkill} />
          <Button size="small" variant="secondary" onClick={addSkill}>{i18n().add}</Button>
        </div>
      </Show>
      <div class="character-skill-group fate-stunts"><h3>{i18n().stunts}</h3>
        <Key
          each={stunts().filter((item) => mode() === 'core' ? item.skill !== null : item.approach !== null)}
          by={item => item.id}
        >
          {(stunt) =>
            <article class="fate-stunt">
              <Show
                when={editing()}
                fallback={
                  <div>
                    <div class="fate-stunt-heading">
                      <h4>{stunt().title}</h4>
                      <Show when={mode() === 'core' ? stunt().skill : stunt().approach}>
                        <button type="button" onClick={() => props.onOpenRoll({ provider: 'fate', command: `/check stunt "${stunt().title}"`, title: stunt().title, bonus: stuntLevel(stunt()) })}>
                          {signed(stuntLevel(stunt()))}
                        </button>
                      </Show>
                    </div>
                    <p>{stunt().description}</p>
                  </div>
                }
              >
                <div class="fate-stunt-editor">
                  <Input label={i18n().title} value={stunt().title} onInput={(value) => changeStunt(stunt().id, 'title', value)} />
                  <TextArea label={i18n().description} rows="3" value={stunt().description} onInput={(value) => changeStunt(stunt().id, 'description', value)} />
                  <Select label={mode() === 'core' ? i18n().skill : i18n().approaches} options={itemOptions()} selectedValue={mode() === 'core' ? stunt().skill : stunt().approach} onSelect={(value) => changeStunt(stunt().id, mode() === 'core' ? 'skill' : 'approach', value)} />
                  <Button size="small" variant="danger" onClick={() => setStunts(stunts().filter((item) => item.id !== stunt().id))}>{i18n().remove}</Button>
                </div>
              </Show>
            </article>
          }
        </Key>
        <Show when={editing() && stunts().length < 5}>
          <Button size="small" variant="secondary" onClick={addStunt}>{i18n().addStunt}</Button>
        </Show>
      </div>
    </section>
  );
};
