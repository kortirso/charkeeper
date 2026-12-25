import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, Dc20Enhancements, Dc20Range, Select, dc20PriceText } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize, performResponse, translate } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { ancestryCost, Dc20AncestryBuilder } from '../../CharactersLayout/NewCharacterForms/Dc20AncestryBuilder';
import {
  fetchAncestries, fetchCharacterAncestries, fetchEpicBoons, fetchManeuvers, fetchMulticlassFeatures, fetchTalents, learnEpicBoon, learnTalent
} from './api';

const TRANSLATION = {
  en: {
    prestige: 'Prestige',
    chooseBoon: 'Choose an Epic Boon',
    boonOption: 'Bonus',
    takeBoon: 'Take boon',
    requires: 'Requires level',
    invalidBoon: 'This boon is unavailable. Check your choices.',
    health: 'HP',
    path_points: 'Path',
    talent_points: 'Talent',
    epic_boon_points: 'Epic Boon',
    attribute_points: 'Attributes',
    skill_points: 'Skills',
    trade_points: 'Trades',
    attributeLimit: 'Attribute limit',
    masteryLimit: 'Mastery limit',
    maxLevel: 'Level 20 is the highest supported level.',
    useParagon: 'Use a Paragon talent',
    pick: 'Talent option',
    scholar: 'Choose one source or up to three schools',
    pathClass: 'Spell list for your first spellcaster path',
    invalidTalent: 'This combination is unavailable. Check your choices.',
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
    extra: 'Extra',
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
    prestige: 'Престиж',
    chooseBoon: 'Выберите эпический дар',
    boonOption: 'Бонус',
    takeBoon: 'Получить дар',
    requires: 'Требуемый уровень',
    invalidBoon: 'Дар недоступен. Проверьте выбор.',
    health: 'ОЗ',
    path_points: 'Путь',
    talent_points: 'Талант',
    epic_boon_points: 'Эпический дар',
    attribute_points: 'Характеристики',
    skill_points: 'Навыки',
    trade_points: 'Ремёсла',
    attributeLimit: 'Предел характеристик',
    masteryLimit: 'Предел мастерства',
    maxLevel: 'Максимальный поддерживаемый уровень — 20.',
    useParagon: 'Использовать талант Эталона',
    pick: 'Вариант таланта',
    scholar: 'Выберите один источник или до трёх школ',
    pathClass: 'Список заклинаний первого пути заклинателя',
    invalidTalent: 'Такое сочетание недоступно. Проверьте выбор.',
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
    extra: 'Сверх лимита',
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
    prestige: 'Prestigio',
    chooseBoon: 'Elige un don épico',
    boonOption: 'Bonificación',
    takeBoon: 'Obtener don',
    requires: 'Nivel requerido',
    invalidBoon: 'Este don no está disponible. Revisa las opciones.',
    health: 'PS',
    path_points: 'Trayectoria',
    talent_points: 'Talento',
    epic_boon_points: 'Don épico',
    attribute_points: 'Atributos',
    skill_points: 'Habilidades',
    trade_points: 'Oficios',
    attributeLimit: 'Límite de atributo',
    masteryLimit: 'Límite de maestría',
    maxLevel: 'El nivel máximo disponible es 20.',
    useParagon: 'Usar talento de paragón',
    pick: 'Opción del talento',
    scholar: 'Elige una fuente o hasta tres escuelas',
    pathClass: 'Lista de conjuros de la primera trayectoria mágica',
    invalidTalent: 'Esta combinación no está disponible. Revisa las opciones.',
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
    extra: 'Adicionales',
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
        saved={saved()}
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

const EpicBoons = (props) => {
  const [appState] = useAppState();
  const [selected, setSelected] = createSignal();
  const [option, setOption] = createSignal();
  const [pending, setPending] = createSignal(false);
  const [error, setError] = createSignal(false);

  const [catalog] = createResource(
    () => `${props.character.id}:${props.character.level}:${props.character.epic_boon_points}`,
    async (key) => (await fetchEpicBoons(appState.accessToken, key.split(':')[0])).epic_boons
  );

  const available = createMemo(() => (catalog.latest || []).filter((item) => item.available));
  const options = createMemo(() => Object.fromEntries(available().map((item) => [item.id, item.title])));
  const boon = createMemo(() => available().find((item) => item.id === selected()));
  const needsOption = () => Object.keys(boon()?.options || {}).length > 0;
  const choose = (id) => {
    setSelected(id);
    setOption();
    setError(false);
  };

  const save = async () => {
    if (pending() || !boon()) return;
    setPending(true);
    const result = await learnEpicBoon(appState.accessToken, props.character.id, { boon_id: selected(), option: option() });
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        choose();
        props.onSaved(result.character);
      },
      () => setError(true)
    );
    setPending(false);
  };

  return (
    <details class="dc20-option-group">
      <summary>
        <span>{props.i18n.epicBoons}</span>
        <span class="dc20-option-group-count">{props.i18n.remaining} · {props.character.epic_boon_points}</span>
      </summary>
      <div class="dc20-option-group-content">
        <Show when={catalog.latest} fallback={<div class="loading">…</div>}>
          <For each={props.character.epic_boons}>
            {(entry) =>
              <Show when={catalog.latest.find((item) => item.slug === entry.slug)}>
                {(item) =>
                  <details class="dc20-option-group">
                    <summary>{item().title}{entry.option ? ' · ' + item().options[entry.option] : ''}</summary>
                    <p class="dc20-option-group-content">{item().description}</p>
                  </details>
                }
              </Show>
            }
          </For>
          <Show when={props.character.epic_boon_points > 0}>
            <Select label={props.i18n.chooseBoon} options={options()} value={selected()} onSelect={choose} />
            <Show when={boon()}>
              <p class="dc20-detail">{props.i18n.requires} · {boon().level}</p>
              <p>{boon().description}</p>
              <Show when={needsOption()}>
                <Select label={props.i18n.boonOption} options={boon().options} value={option()} onSelect={setOption} />
              </Show>
              <Button disabled={pending() || catalog.loading || (needsOption() && !option())} onClick={save}>{props.i18n.takeBoon}</Button>
            </Show>
            <Show when={error()}><p role="alert">{props.i18n.invalidBoon}</p></Show>
          </Show>
        </Show>
      </div>
    </details>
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
  const [picks, setPicks] = createSignal([]);
  const [useParagon, setUseParagon] = createSignal(false);
  const [talentError, setTalentError] = createSignal(false);
  const [pathClass, setPathClass] = createSignal();

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [maneuvers] = createResource(async () => (await fetchManeuvers(appState.accessToken)).maneuvers);

  const [talents, { refetch: refreshTalents }] = createResource(
    () => `${character().id}:${character().level}:${character().subclass}`,
    async (key) => (await fetchTalents(appState.accessToken, key.split(':')[0])).talents
  );

  const className = (slug) => config.classes[slug] ? localize(config.classes[slug].name, locale()) : slug;
  const currentClass = () => config.classes[character().main_class];
  const previousSubclass = () => currentClass()?.legacy_subclasses?.[character().subclass];
  const subclasses = createMemo(() => ({
    ...translate(currentClass()?.subclasses || {}, locale()),
    paragon: i18n().paragon
  }));

  const selectedTalents = () => character().selected_talents || {};
  const talentPoints = () => character().remaining_talents;
  const paragon = () => useParagon() && character().remaining_paragon > 0;
  const chooseClass = () => !character().spell_class && !character().paths.spellcaster;
  const pathClasses = createMemo(() => Object.fromEntries(
    config.spell_classes.map((key) => [key, className(key)])
  ));
  const grantedManeuver = (slug) => character().features.some((feat) => feat.info?.feats?.includes(slug));
  const learnedManeuver = (slug) => character().maneuvers.includes(slug);
  const maneuverBalance = createMemo(() => {
    if (!maneuvers()) return '…';

    const left = character().maneuver_points - maneuvers().filter((item) => learnedManeuver(item.slug)).length;
    return `${left < 0 ? i18n().extra : i18n().remaining} · ${Math.abs(left)}`;
  });
  const talentCategory = (slug) => ['general', 'multiclass'].includes(slug) ? i18n()[slug] : className(slug);
  const availableTalents = createMemo(() => (talents.latest || []).filter((item) => item.available && (!paragon() || item.paragon)));

  const categories = createMemo(() => Object.fromEntries([
    ['all', i18n().all],
    ...[...new Set(availableTalents().map((item) => item.origin_value))].map((slug) => [slug, talentCategory(slug)])
  ]));

  const activeCategory = () => categories()[category()] ? category() : 'all';

  const visibleTalents = createMemo(() => availableTalents().filter((item) => activeCategory() === 'all' || item.origin_value === activeCategory()));

  const talentChoices = createMemo(() => Object.fromEntries(visibleTalents()
    .map((item) => [item.id, `${item.title} · ${talentCategory(item.origin_value)}`])
    .sort((left, right) => left[1].localeCompare(right[1]))));

  const talent = createMemo(() => visibleTalents().find((item) => item.id === talentId()));
  const isMulticlass = () => talent()?.origin_value === 'multiclass';
  const [features, { refetch: refreshFeatures }] = createResource(
    () => isMulticlass() && character().id,
    async (id) => (await fetchMulticlassFeatures(appState.accessToken, id)).talents
  );

  const featureOwner = (key) => {
    const owner = Object.values(config.classes).find((entry) => entry.subclasses?.[key]);
    return owner ? localize(owner.subclasses[key].name, locale()) : className(key);
  };
  const featureChoices = createMemo(() => Object.fromEntries((isMulticlass() ? features() || [] : [])
    .map((item) => [item.id, `${item.title} · ${featureOwner(item.origin_value)} · ${i18n().level} ${item.level}`])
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
    ...(path === 'spellcaster' && chooseClass() ? { spell_class: pathClass() } : {})
  });

  const toggleManeuver = (slug, checked) => {
    const current = character().maneuvers;
    update({ maneuvers: checked ? [...current, slug] : current.filter((value) => value !== slug) });
  }

  const selectTalent = (id) => {
    batch(() => {
      setTalentId(id);
      setPicks([]);
      setTalentError(false);
      setFeatureId(undefined);
    });
  }

  const changeCategory = (value) => {
    setCategory(value);
    selectTalent(undefined);
  };

  const selectPick = (index, value) => {
    setTalentError(false);
    setPicks((current) => {
      const updated = [...current];
      updated[index] = value;
      return updated;
    });
  };

  const validPicks = () => {
    const values = picks();
    switch (talent()?.selection) {
      case 'pair': return Boolean(values[0] && values[1]);
      case 'single': return Boolean(values[0]);
      case 'scholar': return values.length === 1 || (values.length > 1 && values.every((key) => config.schools[key]));
      default: return !isMulticlass() || Boolean(featureId());
    }
  };

  const saveTalent = async () => {
    if (!validPicks() || pending()) return;
    setPending(true);
    const result = await learnTalent(appState.accessToken, character().id, {
      talent_id: talentId(),
      ...(isMulticlass() ? { talent_feature_id: featureId() } : {}),
      picks: picks(),
      paragon: paragon(),
      additional: !paragon() && talentPoints() <= 0
    });

    if (isSuccessResponse(result)) {
      if (isMulticlass()) await refreshFeatures();
      selectTalent(undefined);
      setUseParagon(false);
      await props.onReloadCharacter();
      await refreshTalents();
    } else setTalentError(true);
    setPending(false);
  };

  return (
    <div class="leveling-form">
      <div class="leveling-summary">
        <div><span>{i18n().level}</span><strong>{character().level}</strong></div>
        <div><span>{i18n().attributeLimit}</span><strong>{character().attribute_limit}</strong></div>
        <div><span>{i18n().masteryLimit}</span><strong>{character().tier}</strong></div>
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
      <Show when={character().next_prestige}>
        {(gains) =>
          <div class="dc20-panel">
            <strong>{i18n().prestige} · {nextLevel()}</strong>
            <div class="combat-tags">
              <For each={Object.entries(gains())}>
                {([key, value]) => <span class="combat-modifier">{i18n()[key]} +{value}</span>}
              </For>
            </div>
          </div>
        }
      </Show>
      <Show when={character().level < 20} fallback={<p class="dc20-detail">{i18n().maxLevel}</p>}>
        <div class="leveling-actions">
          <Button disabled={pending()} onClick={levelUp}>
            {confirmLevel() ? i18n().confirm : i18n().advance} {nextLevel()}
          </Button>
        </div>
      </Show>
      <div class="dc20-options">
        <Show when={character().epic_boon_points > 0 || character().epic_boons.length > 0}>
          <EpicBoons character={character()} i18n={i18n()} onSaved={props.onReplaceCharacter} />
        </Show>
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
            <Show when={chooseClass() && character().path_points > 0}>
              <Select label={i18n().pathClass} options={pathClasses()} value={pathClass()} onSelect={setPathClass} />
            </Show>
            <For each={['martial', 'spellcaster']}>
              {(path) =>
                <div class="dc20-option-row">
                  <span>{i18n()[path]} · {character().paths[path]}</span>
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={pending() || character().path_points < 1 || (path === 'spellcaster' && chooseClass() && !pathClass())}
                    aria-label={i18n()[path]}
                    onClick={() => choosePath(path)}
                  >+</Button>
                </div>
              }
            </For>
          </div>
        </details>
        <details class="dc20-option-group">
          <summary>
            <span>{i18n().maneuvers}</span>
            <span class="dc20-option-group-count">{maneuverBalance()}</span>
          </summary>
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
                              checked={grantedManeuver(item.slug) || learnedManeuver(item.slug)}
                              disabled={pending() || grantedManeuver(item.slug)}
                              label={item.title}
                              onChange={(checked) => toggleManeuver(item.slug, checked)}
                            />
                            <details class="dc20-ancestry-feature-description">
                              <summary class="dc20-spell-summary">
                                <span>{dc20PriceText(item.price, locale()) || item.title}</span>
                                <Dc20Range value={item.info?.range} />
                              </summary>
                              <div class="markdown-content" innerHTML={item.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                              <Dc20Enhancements items={item.info?.enhancements} />
                            </details>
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
                          <For each={item().history}>{(line) => <p class="dc20-detail">{line}</p>}</For>
                          <div class="dc20-option-group-content markdown-content" innerHTML={item().description} /> {/* eslint-disable-line solid/no-innerhtml */}
                        </details>
                      }
                    </Show>
                  }
                </For>
              </Show>
              <Show when={character().remaining_paragon > 0}>
                <Checkbox
                  label={`${i18n().useParagon} · ${character().remaining_paragon}`}
                  checked={paragon()}
                  disabled={pending()}
                  onChange={(checked) => { setUseParagon(checked); changeCategory('all'); }}
                />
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
                label={paragon() || talentPoints() > 0 ? i18n().choose : i18n().additional}
                options={talentChoices()}
                value={talentId()}
                disabled={pending()}
                onSelect={selectTalent}
              />
              <Show when={talent()}>
                <div class="markdown-content" innerHTML={talent().description} /> {/* eslint-disable-line solid/no-innerhtml */}
                <Show when={talent().selection === 'scholar'}>
                  <Select
                    label={i18n().scholar}
                    multiple
                    maxSelected={3}
                    options={talent().options}
                    value={picks()}
                    onSelect={(values) => { setPicks(values); setTalentError(false); }}
                  />
                </Show>
                <For each={talent().selection === 'pair' ? [0, 1] : talent().selection === 'single' ? [0] : []}>
                  {(index) =>
                    <Select
                      label={`${i18n().pick} ${index + 1}`}
                      options={talent().options}
                      value={picks()[index]}
                      onSelect={(value) => selectPick(index, value)}
                    />
                  }
                </For>
                <Show when={talentError()}><p role="alert">{i18n().invalidTalent}</p></Show>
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
                  <Button size="small" disabled={pending() || !validPicks()} onClick={saveTalent}>{i18n().save}</Button>
                </div>
              </Show>
            </Show>
          </div>
        </details>
      </div>
    </div>
  );
};
