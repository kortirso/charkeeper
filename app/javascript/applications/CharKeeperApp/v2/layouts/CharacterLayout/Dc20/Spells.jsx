import { createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { DiceIcon } from '../../../assets';
import { Button, Checkbox, ChoiceFilters, Dc20Enhancements, Dc20Range, Input, Select, dc20PriceText } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { fetchCharacterSpells, fetchSpells, forgetSpell, learnSpell } from './api';
import { Dc20TrainingWarning } from './TrainingWarning';

const TRANSLATION = {
  en: {
    sustained: 'Sustained',
    limit: 'Mana spend limit',
    spells: 'Spells known',
    check: 'Spell check',
    attack: 'Spell attack',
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
    showUnavailableTags: 'Show spells with unavailable tags',
    search: 'Search spells',
    spellClass: 'Spellcasting class',
    chooseSchools: 'Choose schools',
    originTags: 'Awakening Event · choose two spell tags',
    save: 'Save',
    duration: 'Duration',
    instant: 'Instantaneous',
    round: '1 round',
    endTurn: 'End of turn',
    hours: 'h',
    minutes: 'min'
  },
  ru: {
    sustained: 'Поддержание',
    limit: 'Предел траты маны',
    spells: 'Известные заклинания',
    check: 'Проверка заклинания',
    attack: 'Атака заклинанием',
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
    showUnavailableTags: 'Показывать заклинания с недоступными тегами',
    search: 'Поиск заклинаний',
    spellClass: 'Заклинательный класс',
    chooseSchools: 'Выберите школы',
    originTags: 'Пробуждение · выберите две метки заклинаний',
    save: 'Сохранить',
    duration: 'Длительность',
    instant: 'Мгновенно',
    round: '1 раунд',
    endTurn: 'До конца хода',
    hours: 'ч',
    minutes: 'мин'
  },
  es: {
    sustained: 'Mantenido',
    limit: 'Límite de gasto de maná',
    spells: 'Conjuros conocidos',
    check: 'Prueba de conjuro',
    attack: 'Ataque de conjuro',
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
    showUnavailableTags: 'Mostrar conjuros con etiquetas no disponibles',
    search: 'Buscar conjuros',
    spellClass: 'Clase lanzadora',
    chooseSchools: 'Elige escuelas',
    originTags: 'Despertar · elige dos etiquetas de conjuro',
    save: 'Guardar',
    duration: 'Duración',
    instant: 'Instantánea',
    round: '1 ronda',
    endTurn: 'Fin del turno',
    hours: 'h',
    minutes: 'min'
  }
};

const SCHOOL_COUNTS = { spellblade: 2, warlock: 3 };
const CLASS_SOURCES = { cleric: 'divine', druid: 'primal', wizard: 'arcane' };

export const Dc20Spells = (props) => {
  const character = () => props.character;

  const [catalogOpen, setCatalogOpen] = createSignal(false);
  const [showUnavailableTags, setShowUnavailableTags] = createSignal(false);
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
  const classOptions = createMemo(() => Object.fromEntries(config.spell_classes.map((slug) => [
    slug, localize(config.classes[slug].name, locale())
  ])));
  const spellClass = () => character().spell_class;
  const filter = () => character().spell_filter || {};
  const currentSpells = createMemo(() => (catalog() || []).filter((spell) => !spell.info?.retired));
  const tagChoices = createMemo(() => Object.fromEntries(currentSpells().flatMap((spell) => (
    (spell.base_origin_values || []).map((tag, index) => [tag, spell.origin_values?.[index] || tag])
  ))));
  const schoolCount = () => SCHOOL_COUNTS[spellClass()];
  const requiresSchools = () => schoolCount() && filter().schools?.length !== schoolCount();
  const requiresSource = () => spellClass() === 'sorcerer' && !filter().source;
  const hasExtras = () => filter().extra_sources?.length || filter().bonus_schools?.length;
  const ready = () => (spellClass() || (hasExtras() && !character().paths.spellcaster)) && !requiresSchools() && !requiresSource();
  const allowedSource = () => filter().source || CLASS_SOURCES[spellClass()];
  const defaultSource = () => hasExtras() || filter().tags?.length || filter().schools?.length ? '' : allowedSource() ?? '';
  const source = () => catalogOpen() ? catalogSource() ?? defaultSource() : learnedSource();
  const school = () => catalogOpen() ? catalogSchool() : learnedSchool();
  const setSource = (slug) => (catalogOpen() ? setCatalogSource : setLearnedSource)(slug);
  const setSchool = (slug) => (catalogOpen() ? setCatalogSchool : setLearnedSchool)(slug);
  const loading = () => catalog() === undefined || learned() === undefined;
  const learnedIds = createMemo(() => new Set((learned() || []).map((spell) => spell.spell_id)));

  const allowedSchools = createMemo(() => new Set([...(filter().schools || []), ...(filter().bonus_schools || [])]));
  const allowedTags = createMemo(() => new Set(filter().tags || []));
  const matchesSource = (spell) => (
    (allowedSource() && spell.origin_value.includes(allowedSource()))
    || filter().extra_sources?.some((key) => spell.origin_value.includes(key))
  );
  const availableSpells = createMemo(() => currentSpells().filter((spell) => (
    matchesSource(spell)
    || allowedSchools().has(spell.school)
    || spell.base_origin_values?.some((tag) => allowedTags().has(tag))
  )));

  const availableSources = createMemo(() => new Set(defaultSource()
    ? [defaultSource()]
    : availableSpells().flatMap((spell) => spell.origin_value)));

  const availableSchools = createMemo(() => allowedSchools().size
    ? allowedSchools()
    : new Set(currentSpells().filter(matchesSource).map((spell) => spell.school)));

  const catalogSpells = createMemo(() => allowedTags().size && !showUnavailableTags() ? availableSpells() : currentSpells());

  const visibleSpells = createMemo(() => {
    const browsing = catalogOpen();
    const pattern = browsing ? query().trim().toLocaleLowerCase() : '';
    const spells = browsing ? catalogSpells() : catalog() || [];
    return spells.filter((spell) => (
      (browsing || learnedIds().has(spell.id))
      && (!source() || spell.origin_value.includes(source()))
      && (!school() || spell.school === school())
      && (!pattern || [spell.title, ...(spell.origin_values || [])].some((value) => value.toLocaleLowerCase().includes(pattern)))
    ));
  });

  const spellRolls = createMemo(() => [
    { title: i18n().check, bonus: character().spell_check, command: '/check attack spell_check' },
    { title: i18n().attack, bonus: character().spell_attack, command: '/check attack spell' }
  ]);

  const rollSpell = (roll) => props.onOpenRoll({
    provider: 'dc20',
    ...roll,
    initialAdvantage: -character().equipment_penalty,
    maxAdvantage: 10
  });

  const focusProperties = () => character().focus_properties || [];
  const spellRange = (value) => {
    if (value === 1 && focusProperties().includes('Reach')) return 2;
    if (typeof value !== 'number' || value <= 1) return value;

    return value + 10 * focusProperties().filter((key) => key === 'Long-Ranged').length;
  };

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
    if (value === '1,r') return i18n().round;
    if (value === 'end_turn') return i18n().endTurn;
    const [amount, unit] = String(value).split(',');
    return unit ? `${amount} ${unit === 'h' ? i18n().hours : i18n().minutes}` : amount;
  };

  return (
    <section class="domain-cards-v2" aria-busy={loading()}>
      <div class="domain-card-summary dc20-spell-stats">
        <div><span>{i18n().limit}</span><strong>{character().mana_spend_limit}</strong></div>
        <div><span>{i18n().spells}</span><strong>{learnedIds().size} / {character().spells}</strong></div>
        <For each={spellRolls()}>
          {(roll) =>
            <div class="domain-spellcast-stat">
              <span>{roll.title}</span>
              <div class="domain-spellcast-actions">
                <button type="button" aria-label={roll.title} title={roll.title} onClick={() => rollSpell(roll)}>
                  <DiceIcon type="D20" size={20} />
                  <strong>{roll.bonus >= 0 ? '+' : ''}{roll.bonus}</strong>
                </button>
              </div>
            </div>
          }
        </For>
      </div>
      <Dc20TrainingWarning character={character()} spell />
      <Show when={focusProperties().length}>
        <div class="combat-tags">
          <For each={focusProperties()}>
            {(slug) =>
              <span class="combat-modifier">{localize(config.itemTraits[slug]?.name || {}, locale()) || slug}</span>
            }
          </For>
        </div>
      </Show>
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
            <Show when={spellClass() && spellClass() !== character().main_class}><span>{classOptions()[spellClass()]}</span></Show>
            <Show when={filter().signature_school}><span>{i18n().school} · {schools()[filter().signature_school]}</span></Show>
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
          <Show when={catalogOpen() && allowedTags().size > 0}>
            <Checkbox
              label={i18n().showUnavailableTags}
              checked={showUnavailableTags()}
              onChange={setShowUnavailableTags}
            />
          </Show>
        </div>
        <Show when={visibleSpells().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <div class="domain-card-list">
            <For each={visibleSpells()}>
              {(spell) =>
                <details class="dc20-option-group">
                  <summary class="dc20-spell-summary">
                    <span>{spell.title}</span>
                    <span class="dc20-spell-summary-meta">
                      <Dc20Range value={spellRange(spell.info?.range)} />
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
                        spell.base_origin_values?.includes('teleportation') && filter().teleportation_bonus &&
                          `${i18n().limit} · ${character().mana_spend_limit + filter().teleportation_bonus}`,
                        spell.info?.duration && `${i18n().duration} · ${duration(spell.info.duration)}`,
                        spell.info?.sustained && i18n().sustained
                      ].filter(Boolean).join(' / ')}</p>
                      <div class="markdown-content" innerHTML={spell.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                      <Show when={!catalogOpen()}>
                        <Dc20Enhancements spell items={spell.info?.enhancements} />
                      </Show>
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
