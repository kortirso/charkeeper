import { batch, createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { Button, CharacterKeyStats, CharacterResourceSlots, Checkbox, ChoiceFilters, DisclosureCard, Input, SectionHeading, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, translate, modifier } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import config from '../../../data/pathfinder2.json';
import { addCharacterSpell, fetchCharacterSpells, fetchPathfinderSpells, removeCharacterSpell, updateCharacterSpell } from './api';

const TRANSLATION = {
  en: {
    castingClass: 'Casting class',
    default: 'Spellbook',
    focus: 'Focus spells',
    innate: 'Innate spells',
    additional: 'Additional spells',
    back: 'Back to spells',
    prepare: 'Prepare spells',
    attack: 'Spell attack',
    dc: 'Spell DC',
    rank: 'Rank',
    cantrips: 'Cantrips',
    tradition: 'Spell source',
    all: 'All traditions',
    search: 'Search by name',
    learned: 'Learned spells',
    learn: 'Learn',
    forget: 'Forget',
    empty: 'No spells.',
    loading: 'Loading spells…',
    slots: 'Spell slots spent',
    focusPoints: 'Focus Points spent',
    preparationSlots: 'Prepared slots',
    signature: 'Signature spell',
    heightened: 'Heightened to rank',
    uses: 'Uses',
    range: 'Range',
    duration: 'Duration',
    defense: 'Defense',
    sustained: 'Sustained',
    units: {
      self: 'Self',
      touch: 'Touch',
      ft: 'ft',
      mile: 'mile',
      instant: 'Instant',
      r: 'round',
      m: 'min',
      h: 'hr',
      d: 'day',
      ac: 'AC'
    }
  },
  ru: {
    castingClass: 'Класс заклинателя',
    default: 'Книга заклинаний',
    focus: 'Фокальные',
    innate: 'Врождённые',
    additional: 'Дополнительные',
    back: 'К списку заклинаний',
    prepare: 'Подготовить заклинания',
    attack: 'Атака заклинанием',
    dc: 'Сложность спасброска',
    rank: 'Круг',
    cantrips: 'Фокусы',
    tradition: 'Источник заклинаний',
    all: 'Все традиции',
    search: 'Поиск по названию',
    learned: 'Известные заклинания',
    learn: 'Выучить',
    forget: 'Забыть',
    empty: 'Нет заклинаний.',
    loading: 'Загрузка заклинаний…',
    slots: 'Потраченные ячейки',
    focusPoints: 'Потраченные очки фокусировки',
    preparationSlots: 'Подготовлено ячеек',
    signature: 'Коронное заклинание',
    heightened: 'Усилено до круга',
    uses: 'Применения',
    range: 'Дальность',
    duration: 'Длительность',
    defense: 'Защита',
    sustained: 'Поддерживаемое',
    units: {
      self: 'На себя',
      touch: 'Касание',
      ft: 'фт',
      mile: 'миля',
      instant: 'Мгновенно',
      r: 'раунд',
      m: 'мин',
      h: 'ч',
      d: 'дн',
      ac: 'КБ'
    }
  },
  es: {
    castingClass: 'Clase lanzadora',
    default: 'Libro de conjuros',
    focus: 'Conjuros de foco',
    innate: 'Conjuros innatos',
    additional: 'Conjuros adicionales',
    back: 'Volver a los conjuros',
    prepare: 'Preparar conjuros',
    attack: 'Ataque de conjuro',
    dc: 'CD de conjuro',
    rank: 'Rango',
    cantrips: 'Trucos',
    tradition: 'Fuente del conjuro',
    all: 'Todas las tradiciones',
    search: 'Buscar por nombre',
    learned: 'Conjuros aprendidos',
    learn: 'Aprender',
    forget: 'Olvidar',
    empty: 'No hay conjuros.',
    loading: 'Cargando conjuros…',
    slots: 'Espacios gastados',
    focusPoints: 'Puntos de Foco gastados',
    preparationSlots: 'Espacios preparados',
    signature: 'Conjuro característico',
    heightened: 'Intensificado al rango',
    uses: 'Usos',
    range: 'Alcance',
    duration: 'Duración',
    defense: 'Defensa',
    sustained: 'Sostenido',
    units: {
      self: 'A sí mismo',
      touch: 'Toque',
      ft: 'pies',
      mile: 'milla',
      instant: 'Instantáneo',
      r: 'ronda',
      m: 'min',
      h: 'h',
      d: 'día',
      ac: 'CA'
    }
  }
};

const spellRank = (spell) => Number(spell.info?.level ?? spell.level ?? 0);
const selectedCount = (entry, rank) => Number(entry?.value?.[rank]?.selected_count || 0);
const usedCount = (entry, rank) => Number(entry?.value?.[rank]?.used_count || 0);
const sortByTitle = (a, b) => a.title.localeCompare(b.title);

const SpellCard = (props) => {
  const [locale] = useAppLocale();

  const localized = (value) => typeof value === 'object' && value !== null
    ? (localize(value, locale()) || Object.values(value).filter((entry) => typeof entry !== 'object').join(' '))
    : value;

  const meta = createMemo(() => {
    const units = props.labels.units;
    const spellInfo = props.spell.info || {};
    const defense = localized(config.savingThrows[spellInfo.defense]?.name) || units[spellInfo.defense] || spellInfo.defense;

    const measures = ['range', 'duration'].map((key) => {
      const value = localized(spellInfo[key]);
      if (typeof value !== 'string' || value === 'none') return [key, undefined];

      const [amount, unit] = value.split(',');
      return [key, unit ? `${amount} ${units[unit.trim()] || unit.trim()}` : units[value] || value];
    });
    return [...measures, ['defense', defense]].filter(([, value]) => value);
  });

  return (
    <DisclosureCard
      title={
        <span class="spell-card-title">
          <span>{props.spell.title}</span>
          <Show when={props.note}><small>{props.note}</small></Show>
        </span>
      }
      actions={props.actions}
    >
      <div class="pathfinder-panel">
        <Show when={props.spell.origin_values?.length}>
          <div class="combat-tags">
            <For each={props.spell.origin_values}>
              {(value) =>
                <span class="combat-modifier">{value}</span>
              }
            </For>
          </div>
        </Show>
        <Show when={props.spell.price && Object.keys(props.spell.price).length}>
          <p class="markdown-content">
            {Object.entries(props.spell.price).map(([key, value]) => `${value}${key.toUpperCase()}`).join(' · ')}
          </p>
        </Show>
        <For each={meta()}>
          {([key, value]) =>
            <p class="markdown-content">{props.labels[key]} · {value}</p>
          }
        </For>
        <Show when={props.spell.info?.sustained}><p class="markdown-content"><strong>{props.labels.sustained}</strong></p></Show>
        <div class="markdown-content" innerHTML={props.spell.description || ''} />{/* eslint-disable-line solid/no-innerhtml */}
        <For each={props.spell.info?.enhancements}>
          {(enhancement) =>
            <p class="markdown-content">
              <strong>{[localized(enhancement.name), enhancement.time, enhancement.concentrate ? 'C' : undefined].filter(Boolean).join(' · ')}</strong>
              {' '}{localized(enhancement.description)}
            </p>
          }
        </For>
        {props.children}
      </div>
    </DisclosureCard>
  );
};

export const Pathfinder2Spells = (props) => {
  const [archetype, setArchetype] = createSignal('');
  const [book, setBook] = createSignal();
  const [requestedRank, setRank] = createSignal();
  const [catalogRank, setCatalogRank] = createSignal('0');
  const [tradition, setTradition] = createSignal([]);
  const [search, setSearch] = createSignal('');
  const [preparing, setPreparing] = createSignal(false);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const [catalogResponse] = createResource(() => character().id, () => fetchPathfinderSpells(appState.accessToken));
  const [knownResponse, { mutate: setKnown }] = createResource(
    () => character().id,
    (id) => fetchCharacterSpells(appState.accessToken, id)
  );

  const known = () => knownResponse()?.spells || [];
  const catalog = createMemo(() => (catalogResponse()?.spells || []).slice().sort(sortByTitle));
  const archetypes = () => character().archetype_spells || {};
  const classKey = () => archetype() || character().main_class;
  const spellsInfoFor = (source) => source ? archetypes()[source] : character().spells_info;
  const spellsInfo = () => spellsInfoFor(archetype());
  const classSpells = createMemo(() => known().filter((entry) => (entry.prepared_by || '') === archetype()));
  const normalSpells = createMemo(() => classSpells().filter((entry) => ['default', 'additional'].includes(entry.kind)));
  const focusCatalog = createMemo(() => {
    if (!spellsInfo()) return [];

    return catalog().filter((spell) => spell.focus_for === classKey());
  });
  const knownFocusSpells = createMemo(() => known().filter((entry) => entry.kind === 'focus' && spellsInfoFor(entry.prepared_by)));
  const focusSpells = createMemo(() => knownFocusSpells().filter((entry) => (entry.prepared_by || '') === archetype()));
  const allFocusSpells = createMemo(() => new Set(knownFocusSpells()
    .filter((entry) => spellRank(entry.spell) > 0).map((entry) => entry.spell.id)).size);
  const focusSpent = () => Number(character().spent_spell_slots?.focus || 0);
  const focusMaximum = () => Math.min(3, allFocusSpells());
  const innateSpells = createMemo(() => [
    ...classSpells().filter((entry) => entry.kind === 'innate'),
    ...(archetype() ? [] : character().formatted_static_spells || [])
  ]);

  const castingOptions = createMemo(() => Object.fromEntries([
    ['', character().names?.class_name || classKey()],
    ...Object.keys(archetypes()).map((key) => [key, config.classes[key] ? localize(config.classes[key].name, locale()) : key])
  ]));

  const traditionOptions = createMemo(() => translate(config.spellLists, locale()));
  const mainTradition = () => spellsInfo()?.spell_list || character().spell_list || '';
  const prepared = () => spellsInfo()?.prepare === true;
  const spontaneous = () => spellsInfo()?.prepare === false;
  const slots = () => spellsInfo()?.spells_slots || {};
  const spent = () => archetype()
    ? character().spent_archetype_spell_slots?.[archetype()] || {}
    : character().spent_spell_slots || {};
  const numRank = () => Number(rank());
  const cantripRank = () => Math.ceil(character().level / 2);

  const maxRank = createMemo(() => Math.max(
    Number(spellsInfo()?.max_spell_level || 0),
    ...innateSpells().map((entry) => spellRank(entry.spell)),
    ...normalSpells().filter((entry) => entry.kind === 'additional').map((entry) => spellRank(entry.spell)),
    ...normalSpells().flatMap((entry) => Object.keys(entry.value || {}).filter((key) => key !== 'signature').map(Number))
  ));

  const rankOptions = (maximum) => {
    const cantrip = i18n().cantrips;
    return Object.fromEntries(Array.from({ length: maximum + 1 }, (_, rank) => [String(rank), rank === 0 ? cantrip : String(rank)]));
  };

  const currentRankOptions = createMemo(() => ({
    ...(focusCatalog().length || focusSpells().length ? { focus: i18n().focus } : {}),
    ...rankOptions(maxRank())
  }));

  const rank = () => {
    if (Object.hasOwn(currentRankOptions(), requestedRank())) return requestedRank();
    return spellsInfo()?.only_focus && Object.hasOwn(currentRankOptions(), 'focus') ? 'focus' : '0';
  };

  const fullCasting = () => spellsInfo() && !spellsInfo().only_focus;

  const catalogMaxRank = () => book() === 'innate' || (book() === 'additional' && !fullCasting())
    ? 10
    : Number(spellsInfo()?.max_spell_level || 0);

  const currentBookEntries = createMemo(() => new Map(classSpells().filter((entry) => entry.kind === book())
    .map((entry) => [entry.spell.id, entry])));

  const filteredCatalog = createMemo(() => {
    const query = search().trim().toLocaleLowerCase();
    if (book() === 'focus') {
      return focusCatalog().filter((spell) => spellRank(spell) <= cantripRank()
        || currentBookEntries().has(spell.id));
    }
    return catalog().filter((spell) => !spell.focus_for && spellRank(spell) === Number(catalogRank())
      && (!tradition().length || spell.origin_value?.some((source) => tradition().includes(source)))
      && (!query || [spell.title, spell.original_title].some((title) => title?.toLocaleLowerCase().includes(query))));
  });

  const defaultBookEntries = createMemo(() => classSpells().filter((entry) => entry.kind === 'default'));
  const defaultCantrips = createMemo(() => defaultBookEntries().filter((entry) => spellRank(entry.spell) === 0).length);
  const defaultRanked = createMemo(() => {
    const entries = defaultBookEntries().filter((entry) => spellRank(entry.spell) > 0);
    if (!spontaneous()) return entries.length;

    const ranks = Object.keys(slots());
    return entries.reduce((count, entry) => count + ranks.filter((value) => selectedCount(entry, value)).length, 0);
  });

  const rankSlotCount = () => numRank() === 0 ? Number(spellsInfo()?.cantrip_slots || 0) : Number(slots()[rank()] || 0);

  const preparedTotal = createMemo(() => {
    const selectedRank = rank();
    return normalSpells().filter((entry) => entry.kind === 'default').reduce((sum, entry) => sum + selectedCount(entry, selectedRank), 0);
  });

  const spellIsHeightened = (entry) => spontaneous() && entry.value?.signature && numRank() > 0 && Boolean(slots()[rank()])
    && spellRank(entry.spell) <= numRank()
    && Object.keys(entry.value || {}).some((key) => key !== 'signature' && selectedCount(entry, key));

  const castList = createMemo(() => normalSpells().filter((entry) => {
    if (preparing()) {
      if (numRank() === 0) return spellRank(entry.spell) === 0;
      return spellRank(entry.spell) > 0 && spellRank(entry.spell) <= numRank();
    }
    return selectedCount(entry, rank()) > 0 || spellIsHeightened(entry)
      || (entry.kind === 'additional' && !fullCasting() && spellRank(entry.spell) === numRank());
  }));

  const changeClass = (value) => batch(() => {
    setArchetype(value);
    setRank(undefined);
    setPreparing(false);
    setBook(undefined);
  });

  const changeRank = (value) => batch(() => {
    setRank(value);
    if (value === 'focus') setPreparing(false);
  });

  const openBook = (kind) => batch(() => {
    setBook(kind);
    setCatalogRank('0');
    setSearch('');
    const source = mainTradition();
    setTradition(kind === 'default' && source ? [source] : []);
  });

  const runMutation = async (request, args, apply) => {
    if (pending()) return;

    setPending(true);
    try {
      apply(await request(...args));
    } finally {
      setPending(false);
    }
  };

  const upsert = (updated) => setKnown(({ spells = [] } = {}) => ({
    spells: [...spells.filter((entry) => entry.id !== updated.id), updated]
      .sort((a, b) => sortByTitle(a.spell, b.spell))
  }));

  const applySpell = (result) => { if (result.spell) upsert(result.spell); };

  const updateSpell = (id, payload) => runMutation(
    updateCharacterSpell,
    [appState.accessToken, character().id, id, payload],
    applySpell
  );

  const forgetSpell = (entry) => runMutation(
    removeCharacterSpell,
    [appState.accessToken, character().id, entry.id],
    (result) => {
      if (result.result === 'ok') setKnown(({ spells }) => ({ spells: spells.filter((item) => item.id !== entry.id) }));
    }
  );

  const learnSpell = (spell, level) => runMutation(
    addCharacterSpell,
    [appState.accessToken, character().id, spell.id, { kind: book(), prepared_by: archetype() || null, level }],
    applySpell
  );

  const toggleSpell = (spell, entry) => entry ? forgetSpell(entry) : learnSpell(spell, spellRank(spell));

  const toggleRepertoire = (spell, level, entry) => {
    if (!entry) return learnSpell(spell, Number(level));

    const count = selectedCount(entry, level);
    if (count && !Object.keys(entry.value || {}).some((key) => key !== level && key !== 'signature' && selectedCount(entry, key))) {
      return forgetSpell(entry);
    }
    return updateSpell(entry.id, { level: Number(level), ready_to_use: true, selected_count: count ? 0 : 1 });
  };

  const changePreparation = (entry, delta) => {
    const value = selectedCount(entry, rank()) + delta;
    return updateSpell(entry.id, {
      level: numRank(),
      ready_to_use: value > 0 || Object.keys(entry.value || {}).some((key) => key !== rank() && key !== 'signature' && selectedCount(entry, key)),
      selected_count: value,
      used_count: Math.min(usedCount(entry, rank()), value)
    });
  };

  const changeSpent = (level, value) => {
    const payload = level === 'focus' || !archetype()
      ? { spent_spell_slots: { ...character().spent_spell_slots, [level]: value } }
      : { spent_archetype_spell_slots: { ...character().spent_archetype_spell_slots, [archetype()]: { ...spent(), [level]: value } } };
    const replaceCharacter = props.onReplaceCharacter;
    return runMutation(
      updateCharacterAttributesRequest,
      [appState.accessToken, 'pathfinder2', character().id, payload],
      (result) => { if (result.character) replaceCharacter(result.character); }
    );
  };

  const attackRoll = (bonus) => ({ provider: 'pathfinder2', command: '/check attack spell', title: i18n().attack, bonus });
  const castingStats = createMemo(() => [
    ...(spellsInfo()?.spell_attack == null ? [] : [{
      name: i18n().attack,
      value: modifier(spellsInfo().spell_attack),
      scenario: attackRoll(spellsInfo().spell_attack)
    }, { name: i18n().dc, value: spellsInfo().spell_dc }]),
    { name: i18n().cantrips, value: cantripRank() }
  ]);

  const innateAttack = (entry) => entry.spell_attack ?? character().level + (character().level >= 12 ? 4 : 2)
    + Number(character().modified_abilities?.cha || 0);

  const slotPool = createMemo(() => {
    if (rank() === 'focus') {
      return { label: i18n().focusPoints, value: Math.min(focusSpent(), focusMaximum()), maximum: focusMaximum() };
    }
    if (spontaneous() && slots()[rank()]) {
      return { label: i18n().slots, value: spent()[rank()], maximum: slots()[rank()] };
    }
  });

  const isLoading = () => knownResponse.loading || catalogResponse.loading;

  return (
    <section class="pathfinder-panel" aria-busy={isLoading()}>
      <Show when={!isLoading()} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show when={Object.keys(archetypes()).length}>
          <Select label={i18n().castingClass} options={castingOptions()} value={archetype()} onChange={changeClass} disabled={pending()} />
        </Show>
        <Show
          when={!book()}
          fallback={
            <>
              <SectionHeading title={i18n()[book()]}>
                <Button onClick={() => setBook(undefined)}>{i18n().back}</Button>
              </SectionHeading>
              <Show when={book() === 'default' && spellsInfo()?.learn}>
                <div class="domain-card-summary spellbook-totals">
                  <div><span>{i18n().cantrips}</span><strong>{defaultCantrips()} / {spellsInfo().cantrips_amount}</strong></div>
                  <div><span>{i18n().learned}</span><strong>{defaultRanked()} / {spellsInfo().spells_amount}</strong></div>
                </div>
              </Show>
              <Show when={book() !== 'focus'}>
                <ChoiceFilters label={i18n().rank} options={rankOptions(catalogMaxRank())} value={catalogRank()} onSelect={setCatalogRank} />
                <div class="pathfinder-fields">
                  <Select multiple label={i18n().tradition} placeholder={i18n().all} options={traditionOptions()} value={tradition()} onChange={setTradition} />
                  <Input type="search" label={i18n().search} value={search()} onInput={setSearch} />
                </div>
              </Show>
              <Show when={filteredCatalog().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
                <For each={filteredCatalog()}>
                  {(spell) => {
                    const entry = () => currentBookEntries().get(spell.id);
                    const repertoire = () => spontaneous() && spellRank(spell) > 0 && ['default', 'additional'].includes(book());
                    const availableRanks = () => Object.keys(slots()).filter((level) => Number(level) >= spellRank(spell));
                    const capacityReached = (level) => book() === 'default'
                      && defaultBookEntries().filter((item) => selectedCount(item, level)).length >= Number(slots()[level] || 0);
                    return (
                      <SpellCard
                        spell={spell}
                        labels={i18n()}
                        actions={<div class="spell-card-actions">
                          <Show
                            when={repertoire() && availableRanks().length}
                            fallback={
                              <Button
                                size="small"
                                variant="secondary"
                                disabled={pending() || (!entry() && spontaneous() && book() === 'default' && defaultCantrips() >= spellsInfo().cantrips_amount && spellRank(spell) === 0)}
                                onClick={() => toggleSpell(spell, entry())}
                              >
                                {entry() ? i18n().forget : i18n().learn}
                              </Button>
                            }
                          >
                            <For each={availableRanks()}>
                              {(level) =>
                                <Checkbox
                                  label={`${i18n().rank} ${level}`}
                                  checked={selectedCount(entry(), level) > 0}
                                  disabled={pending() || (!selectedCount(entry(), level) && capacityReached(level))}
                                  onChange={() => toggleRepertoire(spell, level, entry())}
                                />
                              }
                            </For>
                          </Show>
                        </div>}
                      />
                    );
                  }}
                </For>
              </Show>
            </>
          }
        >
          <Show when={fullCasting()}>
            <CharacterKeyStats raised items={castingStats()} onOpenRoll={props.onOpenRoll} />
          </Show>
          <div class="pathfinder-actions">
            <Show when={focusCatalog().length}>
              <Button variant="secondary" disabled={pending()} onClick={() => openBook('focus')}>{i18n().focus}</Button>
            </Show>
            <Show when={fullCasting()}>
              <Button variant="secondary" disabled={pending()} onClick={() => openBook('default')}>{i18n().default}</Button>
            </Show>
            <Button variant="secondary" disabled={pending()} onClick={() => openBook('additional')}>{i18n().additional}</Button>
            <Button variant="secondary" disabled={pending()} onClick={() => openBook('innate')}>{i18n().innate}</Button>
          </div>
          <Show when={prepared() && rank() !== 'focus'}>
            <Checkbox class="spell-prepare-toggle" label={i18n().prepare} checked={preparing()} onChange={setPreparing} />
          </Show>
          <ChoiceFilters
            label={i18n().rank}
            options={currentRankOptions()}
            value={rank()}
            onSelect={changeRank}
          />
          <Show when={slotPool()?.maximum > 0}>
            <CharacterResourceSlots
              label={slotPool().label}
              value={slotPool().value}
              maximum={slotPool().maximum}
              onChange={pending() ? undefined : (value) => changeSpent(rank(), value)}
            />
          </Show>
          <Show
            when={rank() !== 'focus'}
            fallback={
              <>
                <Show when={focusSpells().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
                  <For each={focusSpells()}>
                    {(entry) =>
                      <SpellCard spell={entry.spell} labels={i18n()} note={cantripRank() > spellRank(entry.spell) ? `${i18n().heightened} ${cantripRank()}` : undefined} />
                    }
                  </For>
                </Show>
              </>
            }
          >
            <Show when={preparing()}>
              <p>{i18n().preparationSlots} · {preparedTotal()} / {rankSlotCount()}</p>
            </Show>
            <For each={castList()}>
              {(entry) => {
                const count = () => selectedCount(entry, rank());
                const used = () => usedCount(entry, rank());
                const heightened = () => numRank() === 0 ? cantripRank() : numRank();
                const note = () => [
                  entry.kind === 'additional' ? i18n().additional : undefined,
                  !preparing() && heightened() > Math.max(1, spellRank(entry.spell)) ? `${i18n().heightened} ${heightened()}` : undefined
                ].filter(Boolean).join(' · ');
                return (
                  <SpellCard
                    spell={entry.spell}
                    labels={i18n()}
                    note={note()}
                    actions={
                      <Show when={preparing() || (prepared() && numRank() > 0)}>
                        <div class="spell-card-actions">
                          <Show when={preparing()} fallback={
                            <CharacterResourceSlots
                              compact
                              label={i18n().slots}
                              value={used()}
                              maximum={count()}
                              onChange={pending() ? undefined : (value) => updateSpell(entry.id, { level: numRank(), used_count: value })}
                            />
                          }>
                            <Button size="small" variant="secondary" disabled={pending() || count() === 0} onClick={() => changePreparation(entry, -1)}>−</Button>
                            <output>{count()}</output>
                            <Button
                              size="small"
                              variant="secondary"
                              disabled={pending() || (numRank() === 0 && count() > 0) || (entry.kind === 'default' && preparedTotal() >= rankSlotCount())}
                              onClick={() => changePreparation(entry, 1)}
                            >+</Button>
                          </Show>
                        </div>
                      </Show>
                    }
                  >
                    <Show when={!preparing() && spontaneous() && !archetype() && character().can_have_signature_spells && numRank() > 0}>
                      <div class="pathfinder-actions">
                        <Checkbox label={i18n().signature} checked={Boolean(entry.value?.signature)} disabled={pending()} onChange={(value) => updateSpell(entry.id, { signature: value })} />
                      </div>
                    </Show>
                  </SpellCard>
                );
              }}
            </For>
            <Show when={!preparing()}>
              <For each={innateSpells().filter((entry) => spellRank(entry.spell) === numRank())}>
                {(entry) =>
                  <SpellCard spell={entry.spell} labels={i18n()} note={i18n().innate}>
                    <div class="pathfinder-actions">
                      <Button size="small" variant="secondary" onClick={() => props.onOpenRoll(attackRoll(innateAttack(entry)))}>
                        {i18n().attack} {modifier(innateAttack(entry))}
                      </Button>
                      <span>{i18n().dc} · {entry.spell_dc ?? 10 + innateAttack(entry)}</span>
                      <Show when={entry.limit}><span>{i18n().uses} · {entry.limit}</span></Show>
                    </div>
                  </SpellCard>
                }
              </For>
            </Show>
            <Show when={!castList().length && (preparing() || !innateSpells().some((entry) => spellRank(entry.spell) === numRank()))}>
              <p class="empty-state">{i18n().empty}</p>
            </Show>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
