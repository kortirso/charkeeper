import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { LevelChevron } from '../../../assets';
import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add skill',
    cancel: 'Cancel',
    decrease: 'Decrease',
    edit: 'Edit',
    expert: 'Expert',
    increase: 'Increase',
    legendary: 'Legendary',
    master: 'Master',
    points: 'Points left',
    rank: 'Rank',
    remove: 'Remove',
    save: 'Save',
    skills: 'Skills',
    trained: 'Trained',
    untrained: 'Untrained'
  },
  ru: {
    add: 'Добавить навык',
    cancel: 'Отмена',
    decrease: 'Уменьшить',
    edit: 'Изменить',
    expert: 'Экспертный',
    increase: 'Увеличить',
    legendary: 'Легендарный',
    master: 'Мастерский',
    points: 'Осталось очков',
    rank: 'Ранг',
    remove: 'Удалить',
    save: 'Сохранить',
    skills: 'Навыки',
    trained: 'Изучено',
    untrained: 'Не изучено'
  },
  es: {
    add: 'Añadir habilidad',
    cancel: 'Cancelar',
    decrease: 'Reducir',
    edit: 'Editar',
    expert: 'Experto',
    increase: 'Aumentar',
    legendary: 'Legendario',
    master: 'Maestro',
    points: 'Puntos restantes',
    rank: 'Rango',
    remove: 'Eliminar',
    save: 'Guardar',
    skills: 'Habilidades',
    trained: 'Entrenado',
    untrained: 'No entrenado'
  }
};

const randomSlug = () => `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
const rankOf = (skill, provider) => provider === 'dnd5' ? (skill.selected ? 1 : 0) : Number(skill.level || 0);
const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';

export const CharacterSkills = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal([]);
  const [customValues, setCustomValues] = createSignal({});
  const [newName, setNewName] = createSignal('');
  const [newAbility, setNewAbility] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const provider = () => props.character.provider;
  const maximum = () => ({ dnd5: 1, dnd2024: 2, pathfinder2: 4, nimble: 10, cosmere: 5 })[provider()] || 1;
  const customSource = () => provider() === 'pathfinder2' ? props.character.lores : props.character.additional_skills;
  const canAdd = () => ['pathfinder2', 'cosmere'].includes(provider());
  const hasRankChevron = () => ['pathfinder2', 'cosmere'].includes(provider());
  const pointsField = () => ['nimble', 'cosmere'].includes(provider()) ? 'skill_points' : null;
  const usedDelta = createMemo(() => {
    const currentProvider = provider();
    const current = draft().reduce((sum, skill) => sum + rankOf(skill, currentProvider), 0);
    const original = (props.character.skills || []).reduce((sum, skill) => sum + rankOf(skill, currentProvider), 0);
    return current - original;
  });
  const pointsLeft = () => pointsField() ? Number(props.character[pointsField()] || 0) - usedDelta() : null;
  const isCustom = (slug) => Object.prototype.hasOwnProperty.call(customValues(), slug);
  const hasInvalidCustomSkills = () => Object.values(customValues()).some((value) => (
    provider() === 'cosmere' ? !value.name?.trim() : !String(value).trim()
  ));

  createEffect(() => {
    props.character.id;
    props.character.skills;
    if (!editing()) {
      batch(() => {
        setDraft((props.character.skills || []).map((skill) => ({ ...skill })));
        setCustomValues({ ...(customSource() || {}) });
      });
    }
  });

  const nameFor = (skill) => {
    const custom = customValues()[skill.slug];
    if (provider() === 'cosmere' && isCustom(skill.slug)) return custom?.name || '';
    if (isCustom(skill.slug)) return custom;

    const configured = props.config?.skills?.[skill.slug]?.name;
    return configured ? localize(configured, locale()) : skill.name || skill.slug;
  };

  const abilityName = (skill) => {
    const configured = props.config?.abilities?.[skill.ability];
    return configured ? localize(configured.shortName || configured.name, locale()) : skill.ability;
  };

  const rankLabel = (skill) => {
    const rank = rankOf(skill, provider());
    if (provider() !== 'pathfinder2') return `${i18n().rank}: ${rank}`;

    return [i18n().untrained, i18n().trained, i18n().expert, i18n().master, i18n().legendary][rank];
  };

  const updateRank = (slug, direction) => setDraft(draft().map((skill) => {
    if (skill.slug !== slug) return skill;
    const next = Math.min(Math.max(rankOf(skill, provider()) + direction, 0), maximum());
    return provider() === 'dnd5' ? { ...skill, selected: next === 1 } : { ...skill, level: next };
  }));

  const changeCustomName = (slug, name) => {
    if (provider() === 'cosmere') {
      setCustomValues({ ...customValues(), [slug]: { ...customValues()[slug], name } });
    } else setCustomValues({ ...customValues(), [slug]: name });
  };

  const removeSkill = (slug) => {
    const values = { ...customValues() };
    delete values[slug];

    batch(() => {
      setDraft(draft().filter((skill) => skill.slug !== slug));
      setCustomValues(values);
    });
  };

  const addSkill = () => {
    const name = newName().trim();
    if (!name || (provider() === 'cosmere' && !newAbility())) return;

    const slug = randomSlug();
    const ability = provider() === 'pathfinder2' ? 'int' : newAbility();
    batch(() => {
      setDraft([...draft(), { slug, ability, level: 0 }]);
      setCustomValues({ ...customValues(), [slug]: provider() === 'cosmere' ? { name, ability } : name });
      setNewName('');
      setNewAbility('');
    });
  };

  const cancelEditing = () => batch(() => {
    setDraft((props.character.skills || []).map((skill) => ({ ...skill })));
    setCustomValues({ ...(customSource() || {}) });
    setEditing(false);
  });

  const payload = () => {
    if (provider() === 'dnd5') return { selected_skills: draft().filter((skill) => skill.selected).map((skill) => skill.slug) };

    const levels = draft().reduce((result, skill) => { // eslint-disable-line solid/reactivity
      const level = rankOf(skill, provider());
      if (level > 0 || provider() === 'dnd2024') result[skill.slug] = level;
      return result;
    }, {});
    if (provider() === 'dnd2024') return { selected_skills: levels };
    if (provider() === 'pathfinder2') return { selected_skills: levels, lores: customValues() };
    if (provider() === 'nimble') return { skill_levels: levels, skill_points: pointsLeft() };

    return { selected_skills: levels, additional_skills: customValues(), skill_points: pointsLeft() };
  };

  const saveChanges = async () => {
    setPending(true);
    const result = await updateCharacterSkillsRequest(appState.accessToken, provider(), props.character.id, payload());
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

  const openRoll = (skill) => props.onOpenRoll?.({
    provider: provider(),
    command: `/check skill "${skill.slug}"`,
    title: nameFor(skill),
    bonus: skill.modifier ?? skill.total_modifier
  });

  return (
    <section class="character-stat-section character-skills-section">
      <div class="character-stat-heading">
        <div>
          <h2>{i18n().skills}</h2>
          <Show when={pointsField()}>
            <span class="character-stat-heading-hint">
              {i18n().points}: {editing() ? pointsLeft() : props.character[pointsField()]}
            </span>
          </Show>
        </div>
        <Show
          when={editing()}
          fallback={<Button size="small" variant="ghost" onClick={() => setEditing(true)}>{i18n().edit}</Button>}
        >
          <div class="character-stat-edit-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={cancelEditing}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending() || hasInvalidCustomSkills()} onClick={saveChanges}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
      <div class="character-skills-grid">
        <For each={draft()}>
          {(skill) =>
            <article class="character-skill" classList={{ 'character-skill-trained': rankOf(skill, provider()) > 0 }}>
              <Show
                when={editing()}
                fallback={
                  <button type="button" class="character-skill-roll" onClick={() => openRoll(skill)}>
                    <Show
                      when={hasRankChevron()}
                      fallback={<span class="character-skill-rank">{rankOf(skill, provider())}</span>}
                    >
                      <span class="character-skill-rank" role="img" aria-label={rankLabel(skill)} title={rankLabel(skill)}>
                        <LevelChevron size={rankOf(skill, provider())} />
                      </span>
                    </Show>
                    <span class="character-skill-ability">{abilityName(skill)}</span>
                    <span class="character-skill-name">{nameFor(skill)}</span>
                    <strong>{signed(skill.modifier ?? skill.total_modifier)}</strong>
                  </button>
                }
              >
                <div class="character-skill-editor">
                  <Show
                    when={isCustom(skill.slug)}
                    fallback={<span class="character-skill-name">{nameFor(skill)}</span>}
                  >
                    <Input value={nameFor(skill)} aria-label={nameFor(skill) || i18n().skills} onInput={(value) => changeCustomName(skill.slug, value)} />
                  </Show>
                  <div class="character-skill-rank-controls">
                    <button type="button" aria-label={`${i18n().decrease}: ${nameFor(skill)}`} disabled={rankOf(skill, provider()) === 0} onClick={() => updateRank(skill.slug, -1)}>−</button>
                    <strong>{rankOf(skill, provider())}</strong>
                    <button type="button" aria-label={`${i18n().increase}: ${nameFor(skill)}`} disabled={rankOf(skill, provider()) >= maximum() || (pointsField() && pointsLeft() <= 0)} onClick={() => updateRank(skill.slug, 1)}>+</button>
                  </div>
                  <Show when={isCustom(skill.slug)}>
                    <Button size="small" variant="danger" onClick={() => removeSkill(skill.slug)}>{i18n().remove}</Button>
                  </Show>
                </div>
              </Show>
            </article>
          }
        </For>
      </div>
      <Show when={editing() && canAdd()}>
        <div class="character-skill-add">
          <Input value={newName()} placeholder={i18n().skills} onInput={setNewName} />
          <Show when={provider() === 'cosmere'}>
            <Select options={translate(props.config.abilities, locale())} selectedValue={newAbility()} onSelect={setNewAbility} />
          </Show>
          <Button size="small" variant="secondary" onClick={addSkill}>{i18n().add}</Button>
        </div>
      </Show>
    </section>
  );
};
