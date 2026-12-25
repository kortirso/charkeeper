import { createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { DiceIcon } from '../../../assets';
import { Button, ChoiceFilters, Dc20Enhancements, Dc20Range, Input, Select, dc20PriceText } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { fetchCharacterSpells, fetchSpells, forgetSpell, learnSpell } from './api';
import { Dc20TrainingWarning } from './TrainingWarning';

const TRANSLATION = {
  en: {
    limit: 'Mana spend limit',
    spells: 'Spells known',
    check: 'Spell check',
    add: 'Choose spells',
    back: 'Back to learned spells',
    empty: 'No spells found.',
    learned: 'Learned',
    learn: 'Learn',
    forget: 'Forget',
    source: 'Spell source',
    available: 'Available',
    allSources: 'All sources',
    school: 'Spell school',
    allSchools: 'All schools',
    search: 'Search spells',
    spellClass: 'Spellcasting class',
    chooseSchools: 'Choose schools',
    originTags: 'Awakening Event · choose two spell tags',
    save: 'Save',
    duration: 'Duration',
    instant: 'Instantaneous',
    hours: 'h',
    minutes: 'min'
  },
  ru: {
    limit: 'Предел траты маны',
    spells: 'Известные заклинания',
    check: 'Проверка заклинания',
    add: 'Выбрать заклинания',
    back: 'К изученным заклинаниям',
    empty: 'Заклинания не найдены.',
    learned: 'Изучено',
    learn: 'Изучить',
    forget: 'Забыть',
    source: 'Источник заклинаний',
    available: 'Доступно',
    allSources: 'Все источники',
    school: 'Школа заклинаний',
    allSchools: 'Все школы',
    search: 'Поиск заклинаний',
    spellClass: 'Заклинательный класс',
    chooseSchools: 'Выберите школы',
    originTags: 'Пробуждение · выберите две метки заклинаний',
    save: 'Сохранить',
    duration: 'Длительность',
    instant: 'Мгновенно',
    hours: 'ч',
    minutes: 'мин'
  },
  es: {
    limit: 'Límite de gasto de maná',
    spells: 'Conjuros conocidos',
    check: 'Prueba de conjuro',
    add: 'Elegir conjuros',
    back: 'Volver a conjuros aprendidos',
    empty: 'No se encontraron conjuros.',
    learned: 'Aprendido',
    learn: 'Aprender',
    forget: 'Olvidar',
    source: 'Fuente de conjuros',
    available: 'Disponible',
    allSources: 'Todas las fuentes',
    school: 'Escuela de conjuros',
    allSchools: 'Todas las escuelas',
    search: 'Buscar conjuros',
    spellClass: 'Clase lanzadora',
    chooseSchools: 'Elige escuelas',
    originTags: 'Despertar · elige dos etiquetas de conjuro',
    save: 'Guardar',
    duration: 'Duración',
    instant: 'Instantánea',
    hours: 'h',
    minutes: 'min'
  }
};

const SCHOOL_COUNTS = { bard: 1, spellblade: 2, warlock: 3 };
const CLASS_SOURCES = { cleric: 'divine', druid: 'primal', wizard: 'arcane' };
const CLASS_TAGS = {
  bard: ['embolden', 'enfeeble', 'healing', 'illusion', 'sound'],
  spellblade: ['weapon', 'ward']
};
const SPELLCASTERS = ['bard', 'cleric', 'druid', 'sorcerer', 'spellblade', 'warlock', 'wizard'];

export const Dc20Spells = (props) => {
  const character = () => props.character;

  const [catalogOpen, setCatalogOpen] = createSignal(false);
  const [catalogSource, setCatalogSource] = createSignal();
  const [catalogSchool, setCatalogSchool] = createSignal('');
  const [learnedSource, setLearnedSource] = createSignal('');
  const [learnedSchool, setLearnedSchool] = createSignal('');
  const [query, setQuery] = createSignal('');
  const [choice, setChoice] = createSignal();
  const [originTags, setOriginTags] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const [catalog] = createResource(async () => (await fetchSpells(appState.accessToken)).spells
    ?.sort((left, right) => left.title.localeCompare(right.title)));
  const [learned, { mutate: setLearned }] = createResource(() => character().id, async (id) => (
    (await fetchCharacterSpells(appState.accessToken, id)).spells
  ));

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const sources = createMemo(() => translate(config.spell_lists, locale()));
  const schools = createMemo(() => translate(config.schools, locale()));
  const classOptions = createMemo(() => Object.fromEntries(SPELLCASTERS.map((slug) => [
    slug, localize(config.classes[slug].name, locale())
  ])));
  const spellClass = () => character().spell_class;
  const filter = () => character().spell_filter || {};
  const tagChoices = createMemo(() => Object.fromEntries((catalog() || []).flatMap((spell) => (
    (spell.base_origin_values || []).map((tag, index) => [tag, spell.origin_values?.[index] || tag])
  ))));
  const schoolCount = () => SCHOOL_COUNTS[spellClass()];
  const requiresSchools = () => schoolCount() && filter().schools?.length !== schoolCount();
  const requiresSource = () => spellClass() === 'sorcerer' && !filter().source;
  const ready = () => spellClass() && !requiresSchools() && !requiresSource();
  const allowedSource = () => filter().source || CLASS_SOURCES[spellClass()];
  const defaultSource = () => filter().tags?.length ? '' : allowedSource() ?? '';
  const source = () => catalogOpen() ? catalogSource() ?? defaultSource() : learnedSource();
  const school = () => catalogOpen() ? catalogSchool() : learnedSchool();
  const setSource = (slug) => (catalogOpen() ? setCatalogSource : setLearnedSource)(slug);
  const setSchool = (slug) => (catalogOpen() ? setCatalogSchool : setLearnedSchool)(slug);
  const loading = () => catalog() === undefined || learned() === undefined;
  const learnedIds = createMemo(() => new Set((learned() || []).map((spell) => spell.spell_id)));

  const availableSpells = createMemo(() => {
    const allowedTags = filter().tags || CLASS_TAGS[spellClass()] || [];

    return (catalog() || []).filter((spell) => (
      spell.origin_value.includes(allowedSource())
      || filter().schools?.includes(spell.school)
      || spell.base_origin_values?.some((tag) => allowedTags.includes(tag))
    ));
  });

  const availableSources = createMemo(() => new Set(defaultSource()
    ? [defaultSource()]
    : availableSpells().flatMap((spell) => spell.origin_value)));

  const availableSchools = createMemo(() => new Set(filter().schools?.length
    ? filter().schools
    : availableSpells().map((spell) => spell.school)));

  const visibleSpells = createMemo(() => {
    const browsing = catalogOpen();
    const pattern = browsing ? query().trim().toLocaleLowerCase() : '';
    return (catalog() || []).filter((spell) => (
      (browsing || learnedIds().has(spell.id))
      && (!source() || spell.origin_value.includes(source()))
      && (!school() || spell.school === school())
      && (!pattern || [spell.title, ...(spell.origin_values || [])].some((value) => value.toLocaleLowerCase().includes(pattern)))
    ));
  });

  const spellAttack = () => character().spell_attack;
  const rollSpellCheck = () => props.onOpenRoll({
    provider: 'dc20',
    command: '/check attack spell',
    title: i18n().check,
    bonus: spellAttack(),
    maxAdvantage: 10
  });

  const saveSetup = async () => {
    const payload = !spellClass()
      ? { spell_class: choice(), spell_filter: { schools: [] } }
      : { spell_filter: requiresSchools() ? { schools: choice() } : { source: choice() } };

    await saveFilter(payload);
  };

  const saveFilter = async (payload) => {
    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', character().id, payload);

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        setChoice(undefined);
        setOriginTags(undefined);
        props.onReplaceCharacter(result.character);
      }
    );
    setPending(false);
  };

  const toggleSpell = async (id) => {
    const known = learnedIds().has(id);

    setPending(true);
    const result = await (known ? forgetSpell : learnSpell)(appState.accessToken, character().id, id);
    performResponse(
      result,
      function() {
        setLearned((current) => known ? current.filter((spell) => spell.spell_id !== id) : [...current, result.spell]);
      }
    );
    setPending(false);
  };

  const duration = (value) => {
    if (value === 'instant') return i18n().instant;
    const [amount, unit] = String(value).split(',');
    return unit ? `${amount} ${unit === 'h' ? i18n().hours : i18n().minutes}` : amount;
  };

  return (
    <section class="domain-cards-v2" aria-busy={loading()}>
      <div class="domain-card-summary">
        <div><span>{i18n().limit}</span><strong>{character().mana_spend_limit}</strong></div>
        <div><span>{i18n().spells}</span><strong>{learnedIds().size} / {character().spells}</strong></div>
        <div class="domain-spellcast-stat">
          <span>{i18n().check}</span>
          <div class="domain-spellcast-actions">
            <button type="button" aria-label={i18n().check} title={i18n().check} onClick={rollSpellCheck}>
              <DiceIcon type="D20" size={20} />
              <strong>{spellAttack() >= 0 ? `+${spellAttack()}` : spellAttack()}</strong>
            </button>
          </div>
        </div>
      </div>
      <Dc20TrainingWarning character={character()} spell />
      <Show when={!ready()}>
        <div class="inset-panel dc20-panel">
          <Select
            label={!spellClass() ? i18n().spellClass : requiresSchools() ? `${i18n().chooseSchools} (${schoolCount()})` : i18n().source}
            options={!spellClass() ? classOptions() : requiresSchools() ? schools() : sources()}
            multiple={Boolean(requiresSchools())}
            maxSelected={schoolCount()}
            value={choice()}
            onSelect={setChoice}
          />
          <Button
            disabled={pending() || !choice() || (requiresSchools() && choice().length !== schoolCount())}
            onClick={saveSetup}
          >{i18n().save}</Button>
        </div>
      </Show>
      <Show when={!loading()} fallback={<div class="loading">…</div>}>
        <Show when={ready() && filter().origin_tags}>
          <div class="inset-panel dc20-panel">
            <Select
              searchable
              multiple
              maxSelected={2}
              label={i18n().originTags}
              options={tagChoices()}
              value={originTags() ?? filter().origin_tags}
              onSelect={setOriginTags}
            />
            <Button
              disabled={pending() || originTags()?.length !== 2}
              onClick={() => saveFilter({ spell_filter: { source: filter().source, origin_tags: originTags() } })}
            >
              {i18n().save}
            </Button>
          </div>
        </Show>
        <Show when={ready()}>
          <div class="domain-card-toolbar">
            <Show when={spellClass() !== character().main_class}><span>{classOptions()[spellClass()]}</span></Show>
            <Button class="domain-card-add" onClick={() => setCatalogOpen(!catalogOpen())}>
              {catalogOpen() ? i18n().back : i18n().add}
            </Button>
          </div>
        </Show>
        <Show when={catalogOpen()}>
          <Input label={i18n().search} value={query()} onInput={setQuery} />
        </Show>
        <div class="dc20-spell-filter-panel">
          <ChoiceFilters class="dc20-spell-filters"
            label={i18n().source}
            all={i18n().allSources}
            options={sources()}
            available={availableSources()}
            availableLabel={i18n().available}
            value={source()}
            onSelect={setSource}
          />
          <ChoiceFilters class="dc20-spell-filters"
            label={i18n().school}
            all={i18n().allSchools}
            options={schools()}
            available={availableSchools()}
            availableLabel={i18n().available}
            value={school()}
            onSelect={setSchool}
          />
        </div>
        <Show when={visibleSpells().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <div class="domain-card-list">
            <For each={visibleSpells()}>
              {(spell) =>
                <details class="dc20-option-group">
                  <summary class="dc20-spell-summary">
                    <span>{spell.title}</span>
                    <span class="dc20-spell-summary-meta">
                      <Dc20Range value={spell.info?.range} />
                      <span class="dc20-option-group-count">{schools()[spell.school]}</span>
                    </span>
                  </summary>
                  <div class="dc20-option-group-content">
                    <div class="dc20-panel">
                      <div class="combat-tags">
                        <For each={spell.origin_value}>
                          {(slug) =>
                            <span class="combat-modifier">{sources()[slug] || slug}</span>
                          }
                        </For>
                        <For each={spell.origin_values}>
                          {(tag) =>
                            <span class="combat-modifier">{tag}</span>
                          }
                        </For>
                      </div>
                      <p class="dc20-detail">{[
                        dc20PriceText(spell.price, locale()),
                        spell.info?.duration && `${i18n().duration} · ${duration(spell.info.duration)}`
                      ].filter(Boolean).join(' / ')}</p>
                      <div class="markdown-content" innerHTML={spell.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                      <Dc20Enhancements items={spell.info?.enhancements} />
                      <Show when={learnedIds().has(spell.id) || catalogOpen()}>
                        <div class="dc20-panel-actions">
                          <Show when={catalogOpen() && learnedIds().has(spell.id)}><span>{i18n().learned}</span></Show>
                          <Button size="small" variant="secondary" disabled={pending()} onClick={() => toggleSpell(spell.id)}>
                            {learnedIds().has(spell.id) ? i18n().forget : i18n().learn}
                          </Button>
                        </div>
                      </Show>
                    </div>
                  </div>
                </details>
              }
            </For>
          </div>
        </Show>
      </Show>
    </section>
  );
};
