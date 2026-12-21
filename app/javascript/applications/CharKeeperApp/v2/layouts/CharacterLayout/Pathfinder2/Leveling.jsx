import { batch, createEffect, createMemo, createSignal, For, on, Show } from 'solid-js';

import { Close } from '../../../assets';
import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { addPathfinderTalent, fetchPathfinderTalents, removePathfinderTalent } from './api';

const TRANSLATION = {
  en: {
    level: 'Current level',
    levelUp: 'Advance to level {{level}}',
    confirmLevel: 'Confirm level {{level}}',
    maxLevel: 'Maximum level reached',
    experience: 'Experience',
    save: 'Save',
    featLevel: 'Level {{level}}',
    ancestry: 'Ancestry feat',
    class: 'Class feat',
    skill: 'Skill feat',
    general: 'General feat',
    archetype: 'Archetype feat',
    additional: 'Additional feat',
    choose: 'Choose feat',
    addExtra: 'Add an additional feat',
    add: 'Add feat',
    remove: 'Remove',
    tags: 'Filter by tags',
    feat: 'Feat',
    empty: 'No feats match these filters.',
    cancel: 'Cancel',
    loading: 'Loading feats…',
    retry: 'Retry'
  },
  ru: {
    level: 'Текущий уровень',
    levelUp: 'Повысить до {{level}} уровня',
    confirmLevel: 'Подтвердить {{level}} уровень',
    maxLevel: 'Достигнут максимальный уровень',
    experience: 'Опыт',
    save: 'Сохранить',
    featLevel: 'Уровень {{level}}',
    ancestry: 'Черта народа',
    class: 'Классовая черта',
    skill: 'Черта навыка',
    general: 'Общая черта',
    archetype: 'Черта архетипа',
    additional: 'Дополнительная черта',
    choose: 'Выбрать черту',
    addExtra: 'Добавить дополнительную черту',
    add: 'Добавить черту',
    remove: 'Удалить',
    tags: 'Фильтр по тегам',
    feat: 'Черта',
    empty: 'По этим фильтрам черт нет.',
    cancel: 'Отмена',
    loading: 'Загружаем черты…',
    retry: 'Повторить'
  },
  es: {
    level: 'Nivel actual',
    levelUp: 'Subir al nivel {{level}}',
    confirmLevel: 'Confirmar nivel {{level}}',
    maxLevel: 'Nivel máximo alcanzado',
    experience: 'Experiencia',
    save: 'Guardar',
    featLevel: 'Nivel {{level}}',
    ancestry: 'Dote de ascendencia',
    class: 'Dote de clase',
    skill: 'Dote de habilidad',
    general: 'Dote general',
    archetype: 'Dote de arquetipo',
    additional: 'Dote adicional',
    choose: 'Elegir dote',
    addExtra: 'Añadir una dote adicional',
    add: 'Añadir dote',
    remove: 'Eliminar',
    tags: 'Filtrar por etiquetas',
    feat: 'Dote',
    empty: 'No hay dotes que coincidan con los filtros.',
    cancel: 'Cancelar',
    loading: 'Cargando dotes…',
    retry: 'Reintentar'
  }
};

const MAX_LEVEL = 20;
const MAX_EXPERIENCE = 10_000;
const ANCESTRY_LEVELS = [1, 5, 9, 13, 17];
const GENERAL_LEVELS = [3, 7, 11, 15, 19];

const regularSlots = (character, level) => [
  ANCESTRY_LEVELS.includes(level) && 'ancestry',
  (level % 2 === 0 || (level === 1 && (!character.spells_info || character.spells_info.only_focus))) && 'class',
  (character.main_class === 'rogue' || level % 2 === 0) && 'skill',
  GENERAL_LEVELS.includes(level) && 'general'
].filter(Boolean);

const groupSelections = (selections, key) => {
  const groups = new Map();

  for (const selection of selections) {
    const value = selection[key];
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(selection);
  }

  return groups;
};

export const Pathfinder2Leveling = (props) => {
  const [catalog, setCatalog] = createSignal();
  const [confirmingLevel, setConfirmingLevel] = createSignal(false);
  const [experience, setExperience] = createSignal('');
  const [slot, setSlot] = createSignal();
  const [tags, setTags] = createSignal([]);
  const [featId, setFeatId] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  let pickerTrigger;

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const characterId = createMemo(() => character().id);
  const currentLevel = createMemo(() => character().level);
  const currentExperience = createMemo(() => character().experience ?? 0);
  const selections = () => catalog()?.character_feats || [];
  const selectionsByLevel = createMemo(() => groupSelections(selections(), 'level'));

  const levels = createMemo(() => [...new Set([
    ...Array.from({ length: currentLevel() }, (_, index) => index + 1),
    ...selectionsByLevel().keys()
  ])].sort((left, right) => left - right));

  const tagOptions = createMemo(() => Object.fromEntries(
    Object.entries(catalog()?.tags || {}).sort(([, left], [, right]) => left.localeCompare(right, locale()))
  ));

  const selectedIds = createMemo(() => new Set(selections().map((selection) => selection.feat.id)));

  const availableFeats = createMemo(() => {
    const target = slot();
    if (!target || !catalog()) return [];

    const characterFeatures = Object.values(character().selected_features || {}).flat();

    return catalog().feats.filter((feat) => {
      if (!feat.info?.multiple && selectedIds().has(feat.id)) return false;
      if (!tags().every((tag) => feat.origin_values.includes(tag))) return false;
      if (target.type === 'additional') return true;

      const conditions = feat.conditions || {};
      if ((conditions.level || 1) > target.level || conditions.exclude_class === character().main_class) return false;
      if (conditions.selected_feature && !characterFeatures.includes(conditions.selected_feature)) return false;

      return feat.origin === target.type || feat.origin_values.includes(target.type);
    }).sort((left, right) => left.title.localeCompare(right.title, locale()));
  });

  const featOptions = createMemo(() => Object.fromEntries(
    availableFeats().map((feat) => [feat.id, `${feat.title} · ${feat.conditions?.level || 1}`])
  ));

  const selectedFeat = createMemo(() => availableFeats().find((feat) => feat.id === featId()));

  const loadCatalog = async () => {
    const id = characterId();
    const result = await fetchPathfinderTalents(appState.accessToken, id);
    if (characterId() !== id) return;

    if (!result.feats) {
      setCatalog(undefined);
      return;
    }

    setCatalog(result);
  };

  createEffect(on(characterId, () => {
    setCatalog(undefined);
    loadCatalog();
  }));

  createEffect(on([characterId, currentLevel], () => setConfirmingLevel(false)));

  createEffect(on([characterId, currentExperience], ([, value]) => setExperience(String(value))));

  const atMaxLevel = () => currentLevel() >= MAX_LEVEL;
  const nextLevel = () => currentLevel() + 1;
  const canSaveExperience = () => {
    const value = Number(experience());
    return experience() !== '' && Number.isInteger(value) && value >= 0 && value <= MAX_EXPERIENCE
      && value !== currentExperience();
  };

  const saveCharacter = async (changes) => {
    const id = characterId();

    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'pathfinder2', id, changes);
    setPending(false);
    if (characterId() !== id) return;

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        props.onCharacterUpdated?.(result.character);
      }
    );
  };

  const levelUp = () => {
    if (pending() || atMaxLevel()) return;

    if (!confirmingLevel()) {
      setConfirmingLevel(true);
      return;
    }

    saveCharacter({ level: nextLevel() });
  };

  const saveExperience = (event) => {
    event.preventDefault();
    if (pending() || !canSaveExperience()) return;

    saveCharacter({ experience: Number(experience()) });
  };

  const closePicker = () => {
    setSlot(undefined);
    pickerTrigger?.focus();
  };

  const handlePickerKeyDown = (event) => {
    if (event.key !== 'Escape') return;

    event.stopPropagation();
    if (!event.defaultPrevented && !pending()) closePicker();
  };

  const openPicker = (type, featLevel, trigger) => {
    const defaultTag = { ancestry: character().race, class: character().main_class }[type];

    pickerTrigger = trigger;
    batch(() => {
      setSlot({ type, level: featLevel });
      setTags(defaultTag && tagOptions()[defaultTag] ? [defaultTag] : []);
      setFeatId(undefined);
    });
  };

  const changeTags = (values) => batch(() => {
    setTags(values);
    setFeatId(undefined);
  });

  const updateSelection = async (request, adding = false) => {
    if (pending()) return;

    const id = characterId();
    setPending(true);

    const result = await request(appState.accessToken, id);
    if (characterId() === id && result.result === 'ok') {
      if (adding) closePicker();
      await Promise.all([loadCatalog(), props.onReloadCharacter()]);
    }
    setPending(false);
  };

  const addFeat = () => {
    const feat = selectedFeat();
    if (!feat) return;

    const selection = { ...slot(), id: feat.id };
    updateSelection((token, id) => addPathfinderTalent(token, id, selection), true);
  };

  const renderDescription = (feat) => (
    <div class="pf2-feat-description">
      <Show when={feat.origin_values.length > 0}>
        <ul class="pf2-feat-tags">
          <For each={feat.origin_values}>
            {(tag) =>
              <li>{tagOptions()[tag] || tag}</li>
            }
          </For>
        </ul>
      </Show>
      <div class="markdown-content" innerHTML={feat.description || ''} />{/* eslint-disable-line solid/no-innerhtml */}
    </div>
  );

  const renderSelection = (selection) => (
    <div class="pf2-feat-selection">
      <details>
        <summary>{selection.feat.title}</summary>
        {renderDescription(selection.feat)}
      </details>
      <Button
        class="pf2-feat-remove"
        variant="ghost"
        size="small"
        disabled={pending()}
        aria-label={`${i18n().remove} ${selection.feat.title}`}
        title={i18n().remove}
        onClick={() => updateSelection((token, id) => removePathfinderTalent(token, id, selection))}
      >
        <Close size={20} />
      </Button>
    </div>
  );

  const renderPicker = () => (
    <div
      class="pf2-feat-picker"
      tabIndex={-1}
      ref={(element) => queueMicrotask(() => element.focus())}
      onKeyDown={handlePickerKeyDown}
    >
      <Select
        multiple
        searchable
        label={i18n().tags}
        options={tagOptions()}
        value={tags()}
        disabled={pending()}
        onChange={changeTags}
      />
      <Show when={availableFeats().length} fallback={<p class="leveling-hint" role="status">{i18n().empty}</p>}>
        <Select searchable label={i18n().feat} options={featOptions()} value={featId()} disabled={pending()} onChange={setFeatId} />
      </Show>
      <Show when={selectedFeat()}>{(feat) => renderDescription(feat())}</Show>
      <div class="pf2-leveling-actions">
        <Button variant="secondary" disabled={pending()} onClick={closePicker}>{i18n().cancel}</Button>
        <Button disabled={pending() || !selectedFeat()} onClick={addFeat}>{i18n().add}</Button>
      </div>
    </div>
  );

  const renderLevel = (featLevel) => {
    const canChoose = () => featLevel <= currentLevel();
    const chosenByType = createMemo(() => groupSelections(selectionsByLevel().get(featLevel) || [], 'type'));
    const slots = createMemo(() => [...new Set([
      ...(canChoose() ? regularSlots(character(), featLevel) : []),
      ...chosenByType().keys()
    ])]);
    const isPicking = (type) => slot()?.level === featLevel && slot()?.type === type;

    return (
      <section class="pf2-leveling-level">
        <h3>{i18n().featLevel.replace('{{level}}', featLevel)}</h3>
        <For each={slots()}>
          {(type) =>
            <div class="pf2-leveling-slot">
              <h4>{i18n()[type] || type}</h4>
              <Show when={chosenByType().get(type)} fallback={
                <Button
                  variant="secondary"
                  size="small"
                  disabled={pending()}
                  aria-expanded={isPicking(type)}
                  onClick={(event) => openPicker(type, featLevel, event.currentTarget)}
                >
                  {i18n().choose}
                </Button>
              }>
                {(selected) =>
                  <For each={selected()}>
                    {renderSelection}
                  </For>
                }
              </Show>
              <Show when={type !== 'additional' && isPicking(type)}>{renderPicker()}</Show>
            </div>
          }
        </For>
        <Show when={canChoose()}>
          <div class="pf2-leveling-actions">
            <Button
              variant="secondary"
              size="small"
              disabled={pending()}
              aria-expanded={isPicking('additional')}
              onClick={(event) => openPicker('additional', featLevel, event.currentTarget)}
            >
              {i18n().addExtra}
            </Button>
          </div>
          <Show when={isPicking('additional')}>{renderPicker()}</Show>
        </Show>
      </section>
    );
  };

  return (
    <div class="leveling-form pf2-leveling">
      <form class="pf2-leveling-settings" onSubmit={saveExperience}>
        <div class="pf2-leveling-advance">
          <p>{i18n().level} <strong>{currentLevel()}</strong></p>
          <Button disabled={pending() || atMaxLevel()} onClick={levelUp}>
            {atMaxLevel()
              ? i18n().maxLevel
              : (confirmingLevel() ? i18n().confirmLevel : i18n().levelUp).replace('{{level}}', nextLevel())}
          </Button>
        </div>
        <Input type="number" label={i18n().experience} min={0} max={MAX_EXPERIENCE} required disabled={pending()} value={experience()} onInput={setExperience} />
        <div class="pf2-leveling-actions">
          <Button type="submit" variant="secondary" disabled={pending() || !canSaveExperience()}>{i18n().save}</Button>
        </div>
      </form>
      <Show when={catalog()} fallback={<p class="loading" role="status">{i18n().loading}</p>}>
        <For each={levels()}>{renderLevel}</For>
      </Show>
    </div>
  );
};
