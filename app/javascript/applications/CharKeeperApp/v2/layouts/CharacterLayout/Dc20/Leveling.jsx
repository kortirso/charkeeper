import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize, performResponse, translate } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { ancestryCost, Dc20AncestryBuilder } from '../../CharactersLayout/NewCharacterForms/Dc20AncestryBuilder';
import {
  fetchAncestries, fetchCharacterAncestries, fetchManeuvers, fetchMulticlassFeatures, fetchTalents, learnTalent
} from './api';

const TRANSLATION = {
  en: {
    level: 'Current level',
    epicBoons: 'Epic Boons',
    advance: 'Advance to level',
    confirm: 'Confirm level',
    subclass: 'Subclass',
    replaceSubclass: 'Choose a new subclass for DC20 0.11. You keep your previous choice until you save.',
    paragon: 'Paragon',
    ancestry: 'Ancestry',
    path: 'Character path',
    remaining: 'Remaining',
    martial: 'Martial path',
    spellcaster: 'Spellcaster path',
    maneuvers: 'Maneuvers',
    attack: 'Attack',
    defense: 'Defense',
    grapple: 'Grapple',
    utility: 'Utility',
    talents: 'Talents',
    selected: 'Selected talents',
    choose: 'Choose a talent',
    additional: 'Choose an additional talent',
    feature: 'Multiclass feature',
    general: 'General',
    multiclass: 'Multiclass',
    category: 'Talent category',
    all: 'All categories',
    save: 'Save',
    saveSubclass: 'Save subclass',
    cancel: 'Cancel'
  },
  ru: {
    level: 'Текущий уровень',
    epicBoons: 'Эпические дары',
    advance: 'Повысить уровень до',
    confirm: 'Подтвердить уровень',
    subclass: 'Подкласс',
    replaceSubclass: 'Выберите новый подкласс для DC20 0.11. Прежний выбор сохранится до подтверждения.',
    paragon: 'Эталон',
    ancestry: 'Родословная',
    path: 'Путь персонажа',
    remaining: 'Осталось',
    martial: 'Путь бойца',
    spellcaster: 'Путь мага',
    maneuvers: 'Приёмы',
    attack: 'Атака',
    defense: 'Защита',
    grapple: 'Захваты',
    utility: 'Вспомогательные',
    talents: 'Таланты',
    selected: 'Выбранные таланты',
    choose: 'Выберите талант',
    additional: 'Выберите дополнительный талант',
    feature: 'Черта мультикласса',
    general: 'Общий',
    multiclass: 'Мультикласс',
    category: 'Категория таланта',
    all: 'Все категории',
    save: 'Сохранить',
    saveSubclass: 'Сохранить подкласс',
    cancel: 'Отменить'
  },
  es: {
    level: 'Nivel actual',
    epicBoons: 'Dones épicos',
    advance: 'Subir al nivel',
    confirm: 'Confirmar nivel',
    subclass: 'Subclase',
    replaceSubclass: 'Elige una nueva subclase para DC20 0.11. Mantendrás la anterior hasta que guardes.',
    paragon: 'Paragón',
    ancestry: 'Ancestría',
    path: 'Trayectoria del personaje',
    remaining: 'Restantes',
    martial: 'Trayectoria marcial',
    spellcaster: 'Trayectoria de lanzador',
    maneuvers: 'Maniobras',
    attack: 'Ataque',
    defense: 'Defensa',
    grapple: 'Agarre',
    utility: 'Utilidad',
    talents: 'Talentos',
    selected: 'Talentos seleccionados',
    choose: 'Elige un talento',
    additional: 'Elige un talento adicional',
    feature: 'Rasgo multiclase',
    general: 'General',
    multiclass: 'Multiclase',
    category: 'Categoría del talento',
    all: 'Todas las categorías',
    save: 'Guardar',
    saveSubclass: 'Guardar subclase',
    cancel: 'Cancelar'
  }
};

const AncestryEditor = (props) => {
  const [draft, setDraft] = createSignal();

  const [appState] = useAppState();

  const [features] = createResource(async () => (await fetchAncestries(appState.accessToken)).ancestries);
  const [saved, { mutate: setSaved }] = createResource(() => props.character.id, (id) => fetchCharacterAncestries(appState.accessToken, id));

  const value = () => draft() || { ancestry_feats: saved() || {} };
  const [valid, setValid] = createSignal(false);
  const budget = () => props.character.ancestry_points + ancestryCost(saved() || {}, features() || []);

  const save = () => {
    const ancestryFeats = value().ancestry_feats;

    props.onUpdate({ ancestry_feats: ancestryFeats }, () => {
      batch(() => {
        setSaved(ancestryFeats);
        setDraft(undefined);
      });
    });
  }

  return (
    <Show when={features() && saved()} fallback={<div class="loading">…</div>}>
      <Dc20AncestryBuilder
        editing
        features={features()}
        ancestryLimit={props.character.ancestry_limit}
        pointBudget={budget()}
        value={value()}
        onChange={setDraft}
        onValidityChange={setValid}
      />
      <Show when={draft()}>
        <div class="dc20-panel-actions">
          <Button size="small" variant="secondary" disabled={props.pending} onClick={() => setDraft(undefined)}>
            {props.i18n.cancel}
          </Button>
          <Button size="small" disabled={props.pending || !valid()} onClick={save}>{props.i18n.save}</Button>
        </div>
      </Show>
    </Show>
  );
};

export const Dc20Leveling = (props) => {
  const character = () => props.character;

  const [pending, setPending] = createSignal(false);
  const [confirmLevel, setConfirmLevel] = createSignal(false);
  const [subclass, setSubclass] = createSignal();
  const [ancestryOpen, setAncestryOpen] = createSignal(false);
  const [category, setCategory] = createSignal('all');
  const [talentId, setTalentId] = createSignal();
  const [featureId, setFeatureId] = createSignal();

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [maneuvers] = createResource(async () => (await fetchManeuvers(appState.accessToken)).maneuvers);

  const [talents, { refetch: refreshTalents }] = createResource(
    () => `${character().id}:${character().level}`,
    async (key) => (await fetchTalents(appState.accessToken, key.split(':')[0])).talents
  );

  const className = (slug) => config.classes[slug] ? localize(config.classes[slug].name, locale()) : slug;
  const currentClass = () => config.classes[character().main_class];
  const previousSubclass = () => currentClass()?.legacy_subclasses?.[character().subclass];
  const subclasses = createMemo(() => ({
    ...translate(currentClass()?.subclasses || {}, locale()),
    paragon: i18n().paragon
  }));

  const talent = createMemo(() => (talents.latest || []).find((item) => item.id === talentId()));
  const isMulticlass = () => talent()?.origin_value === 'multiclass';
  const [features, { refetch: refreshFeatures }] = createResource(
    () => isMulticlass() && character().id,
    async (id) => (await fetchMulticlassFeatures(appState.accessToken, id)).talents
  );

  const selectedTalents = () => character().selected_talents || {};
  const spent = () => Object.values(selectedTalents()).reduce((sum, count) => sum + count, 0) - character().selected_additional_talents;

  const talentPoints = () => character().talent_points - spent();
  const maneuverPoints = () => {
    if (!maneuvers()) return '…';

    return character().maneuver_points - maneuvers().filter((item) => character().maneuvers.includes(item.slug)).length;
  };
  const talentCategory = (slug) => ['general', 'multiclass'].includes(slug) ? i18n()[slug] : className(slug);
  const availableTalents = createMemo(() => (talents.latest || []).filter((item) => item.multiple || !selectedTalents()[item.id]));

  const categories = createMemo(() => Object.fromEntries([
    ['all', i18n().all],
    ...[...new Set(availableTalents().map((item) => item.origin_value))].map((slug) => [slug, talentCategory(slug)])
  ]));

  const activeCategory = () => categories()[category()] ? category() : 'all';

  const visibleTalents = createMemo(() => availableTalents().filter((item) => activeCategory() === 'all' || item.origin_value === activeCategory()));

  const talentChoices = createMemo(() => Object.fromEntries(visibleTalents()
    .map((item) => [item.id, `${item.title} · ${talentCategory(item.origin_value)}`])
    .sort((left, right) => left[1].localeCompare(right[1]))));

  const featureChoices = createMemo(() => Object.fromEntries((isMulticlass() ? features() || [] : [])
    .map((item) => [item.id, `${item.title} · ${className(item.origin_value)}`])
    .sort((left, right) => left[1].localeCompare(right[1]))));

  const update = async (payload, onSaved) => {
    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', character().id, payload);

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        onSaved?.();
        props.onReplaceCharacter(result.character);
        if (payload.level || payload.ancestry_feats || payload.subclass) props.onCharacterUpdated?.(result.character);
      }
    );
    setPending(false);
  }

  const nextLevel = () => character().level + 1;

  const levelUp = () => {
    if (!confirmLevel()) return setConfirmLevel(true);

    return update({ level: nextLevel() }, () => setConfirmLevel(false));
  };

  const changeSubclass = (value) => {
    setSubclass(value);
    setConfirmLevel(false);
  };

  const handleAncestryToggle = (event) => {
    if (event.currentTarget.open) setAncestryOpen(true);
  };

  const choosePath = (path) => update({
    paths: { ...character().paths, [path]: character().paths[path] + 1 },
    path_points: character().path_points - 1
  });

  const toggleManeuver = (slug, checked) => {
    const current = character().maneuvers;
    update({ maneuvers: checked ? [...current, slug] : current.filter((value) => value !== slug) });
  }

  const selectTalent = (id) => {
    batch(() => {
      setTalentId(id);
      setFeatureId(undefined);
    });
  }

  const changeCategory = (value) => {
    setCategory(value);
    selectTalent(undefined);
  };

  const saveTalent = async () => {
    setPending(true);
    const result = await learnTalent(appState.accessToken, character().id, {
      talent_id: talentId(),
      ...(isMulticlass() ? { talent_feature_id: featureId() } : {}),
      additional: talentPoints() <= 0
    });

    if (isSuccessResponse(result)) {
      if (isMulticlass()) await refreshFeatures();
      selectTalent(undefined);
      await props.onReloadCharacter();
      await refreshTalents();
    }
    setPending(false);
  };

  return (
    <div class="leveling-form">
      <div class="leveling-summary">
        <div><span>{i18n().level}</span><strong>{character().level}</strong></div>
        <Show when={character().epic_boon_points > 0}>
          <div><span>{i18n().epicBoons}</span><strong>{character().epic_boon_points}</strong></div>
        </Show>
        <Show when={character().subclass}>
          <div>
            <span>{i18n().subclass}</span>
            <strong>{previousSubclass() ? localize(previousSubclass().name, locale()) : subclasses()[character().subclass] || character().subclass}</strong>
          </div>
        </Show>
      </div>
      <Show when={character().level >= 3 && (!character().subclass || previousSubclass())}>
        <Show when={previousSubclass()}><p class="dc20-detail">{i18n().replaceSubclass}</p></Show>
        <div class="leveling-dependent-fields">
          <Select
            label={i18n().subclass}
            options={subclasses()}
            value={subclass()}
            disabled={pending()}
            onChange={changeSubclass}
          />
          <Button
            variant="secondary"
            disabled={!subclass() || pending()}
            onClick={() => update({ subclass: subclass() }, () => setConfirmLevel(false))}
          >
            {i18n().saveSubclass}
          </Button>
        </div>
      </Show>
      <Show when={character().level < 20}>
        <div class="leveling-actions">
          <Button disabled={pending()} onClick={levelUp}>
            {confirmLevel() ? i18n().confirm : i18n().advance} {nextLevel()}
          </Button>
        </div>
      </Show>
      <div class="dc20-options">
        <details class="dc20-option-group" onToggle={handleAncestryToggle}>
          <summary><span>{i18n().ancestry}</span><span class="dc20-option-group-count">{character().ancestry_points}</span></summary>
          <div class="dc20-option-group-content">
            <Show when={ancestryOpen()}>
              <AncestryEditor character={character()} pending={pending()} i18n={i18n()} onUpdate={update} />
            </Show>
          </div>
        </details>
        <details class="dc20-option-group">
          <summary><span>{i18n().path}</span><span class="dc20-option-group-count">{i18n().remaining} · {character().path_points}</span></summary>
          <div class="dc20-option-group-content">
            <For each={['martial', 'spellcaster']}>
              {(path) =>
                <div class="dc20-option-row">
                  <span>{i18n()[path]} · {character().paths[path]}</span>
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={pending() || character().path_points < 1}
                    aria-label={i18n()[path]}
                    onClick={() => choosePath(path)}
                  >+</Button>
                </div>
              }
            </For>
          </div>
        </details>
        <details class="dc20-option-group">
          <summary><span>{i18n().maneuvers}</span><span class="dc20-option-group-count">{i18n().remaining} · {maneuverPoints()}</span></summary>
          <div class="dc20-option-group-content dc20-panel">
            <Show when={maneuvers()} fallback={<div class="loading">…</div>}>
              <For each={['attack', 'defense', 'grapple', 'utility']}>
                {(group) =>
                  <details class="dc20-option-group">
                    <summary>{i18n()[group]}</summary>
                    <div class="dc20-option-group-content">
                      <For each={maneuvers().filter((item) => item.origin_value === group)}>
                        {(item) =>
                          <div class="dc20-ancestry-feature">
                            <Checkbox
                              checked={character().maneuvers.includes(item.slug)}
                              disabled={pending()}
                              label={item.title}
                              onChange={(checked) => toggleManeuver(item.slug, checked)}
                            />
                            <div class="dc20-ancestry-feature-description markdown-content" innerHTML={item.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                          </div>
                        }
                      </For>
                    </div>
                  </details>
                }
              </For>
            </Show>
          </div>
        </details>
        <details class="dc20-option-group">
          <summary><span>{i18n().talents}</span><span class="dc20-option-group-count">{i18n().remaining} · {talentPoints()}</span></summary>
          <div class="dc20-option-group-content dc20-panel">
            <Show when={talents.latest} fallback={<div class="loading">…</div>}>
              <Show when={Object.keys(selectedTalents()).length > 0}>
                <h4>{i18n().selected}</h4>
                <For each={Object.entries(selectedTalents())}>
                  {([id, count]) =>
                    <Show when={talents.latest.find((item) => item.id === id)}>
                      {(item) =>
                        <details class="dc20-option-group">
                          <summary>{item().title}{count > 1 ? ` × ${count}` : ''}</summary>
                          <div class="dc20-option-group-content markdown-content" innerHTML={item().description} /> {/* eslint-disable-line solid/no-innerhtml */}
                        </details>
                      }
                    </Show>
                  }
                </For>
              </Show>
              <Select
                label={i18n().category}
                options={categories()}
                value={activeCategory()}
                disabled={pending()}
                onSelect={changeCategory}
              />
              <Select
                searchable
                label={talentPoints() > 0 ? i18n().choose : i18n().additional}
                options={talentChoices()}
                value={talentId()}
                disabled={pending()}
                onSelect={selectTalent}
              />
              <Show when={talent()}>
                <div class="markdown-content" innerHTML={talent().description} /> {/* eslint-disable-line solid/no-innerhtml */}
                <Show when={isMulticlass()}>
                  <Select
                    searchable
                    label={i18n().feature}
                    options={featureChoices()}
                    value={featureId()}
                    disabled={pending() || features.loading}
                    onSelect={setFeatureId}
                  />
                  <Show when={features()?.find((item) => item.id === featureId())}>
                    {(item) => <div class="markdown-content" innerHTML={item().description} />} {/* eslint-disable-line solid/no-innerhtml */}
                  </Show>
                </Show>
                <div class="dc20-panel-actions">
                  <Button size="small" disabled={pending() || (isMulticlass() && !featureId())} onClick={saveTalent}>{i18n().save}</Button>
                </div>
              </Show>
            </Show>
          </div>
        </details>
      </div>
    </div>
  );
};
