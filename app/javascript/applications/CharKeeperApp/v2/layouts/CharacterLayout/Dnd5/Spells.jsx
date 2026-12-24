import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, CharacterKeyStats, CharacterResourceSlots, Checkbox, ChoiceFilters, Input, Select } from '../../../components';
import { useAppState } from '../../../context';
import { localize, performResponse, signed, translate } from '../../../helpers';
import classicConfig from '../../../data/dnd5.json';
import config from '../../../data/dnd2024.json';
import { dndClassNames, useDndLocale } from './locale';
import { createDndUpdate } from './update';
import { fetchCharacterSpells, fetchSpells, forgetSpell, learnSpell, updateSpell } from './api';
import { canLearn, canPrepare, dnd5Entry, dnd5Spell, isArcanum, spellLevel } from './spellRules';
import { PreparationHint } from './PreparationHint';
import { SpellCard } from './SpellCard';

const TRANSLATION = {
  en: {
    castingClass: 'Spellcasting class',
    allClasses: 'All classes',
    attack: 'Spell attack',
    dc: 'Save DC',
    cantrips: 'Cantrips',
    prepared: 'Prepared',
    known: 'Known',
    selected: 'Selected',
    arcanum: 'Mystic Arcanum',
    onlyPrepared: 'Only prepared',
    slots: 'Spell slots spent',
    study: 'Learn spells',
    back: 'Spellbook',
    otherClasses: 'Include spells from other classes',
    all: 'All',
    search: 'Search spells',
    level: 'Spell level',
    innate: 'Innate',
    spellSource: 'Spell source',
    alwaysPrepared: 'Always prepared',
    ability: 'Spellcasting ability',
    default: 'Class default',
    learn: 'Learn',
    forget: 'Forget',
    prepare: 'Prepare',
    unspecified: 'Unspecified',
    loading: 'Loading spells…',
    empty: 'No matching spells'
  },
  ru: {
    castingClass: 'Заклинательный класс',
    allClasses: 'Все классы',
    attack: 'Бонус атаки',
    dc: 'Сл спасброска',
    cantrips: 'Заговоры',
    prepared: 'Подготовленные',
    known: 'Известные',
    selected: 'Выбран',
    arcanum: 'Таинственный арканум',
    onlyPrepared: 'Только подготовленные',
    slots: 'Потрачено ячеек',
    study: 'Изучение заклинаний',
    back: 'Книга заклинаний',
    otherClasses: 'Показывать заклинания других классов',
    all: 'Все',
    search: 'Поиск заклинаний',
    level: 'Уровень заклинания',
    innate: 'Врождённые',
    spellSource: 'Источник заклинаний',
    alwaysPrepared: 'Всегда подготовлено',
    ability: 'Магическая характеристика',
    default: 'По классу',
    learn: 'Изучить',
    forget: 'Забыть',
    prepare: 'Подготовить',
    unspecified: 'Не указана',
    loading: 'Загрузка заклинаний…',
    empty: 'Подходящих заклинаний нет'
  },
  es: {
    castingClass: 'Clase lanzadora',
    allClasses: 'Todas las clases',
    attack: 'Ataque de conjuro',
    dc: 'CD de salvación',
    cantrips: 'Trucos',
    prepared: 'Preparados',
    known: 'Conocidos',
    selected: 'Seleccionado',
    arcanum: 'Arcanum místico',
    onlyPrepared: 'Solo preparados',
    slots: 'Espacios gastados',
    study: 'Aprender conjuros',
    back: 'Libro de conjuros',
    otherClasses: 'Incluir conjuros de otras clases',
    all: 'Todos',
    search: 'Buscar conjuros',
    level: 'Nivel de conjuro',
    innate: 'Innatos',
    spellSource: 'Origen de los conjuros',
    alwaysPrepared: 'Siempre preparado',
    ability: 'Aptitud mágica',
    default: 'Según la clase',
    learn: 'Aprender',
    forget: 'Olvidar',
    prepare: 'Preparar',
    unspecified: 'Sin especificar',
    loading: 'Cargando conjuros…',
    empty: 'No hay conjuros que coincidan'
  }
};

const sortSpells = (a, b) => a.title.localeCompare(b.title);

export const DndSpells = (props) => {
  const [selectedClass, setSelectedClass] = createSignal('');
  const [requestedLevel, setRequestedLevel] = createSignal('0');
  const [studying, setStudying] = createSignal(false);
  const [onlyPrepared, setOnlyPrepared] = createSignal(true);
  const [includeOtherClasses, setIncludeOtherClasses] = createSignal(false);
  const [search, setSearch] = createSignal('');
  const [ability, setAbility] = createSignal('');
  const [saving, setSaving] = createSignal(false);

  const [appState] = useAppState();
  const locale = useDndLocale();
  const { update, pending } = createDndUpdate(props);

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const classic = () => character().provider === 'dnd5';
  const classes = () => classic() ? classicConfig.classes : config.classes;
  const casters = createMemo(() => Object.keys(character().spell_classes).filter((slug) =>
    classic() || character().spell_classes[slug].save_dc
  ));
  const classNames = createMemo(() => {
    const names = dndClassNames(character(), locale());
    return {
      ...translate(classes(), locale()),
      ...Object.fromEntries(Object.keys(character().classes).map((slug, index) => [slug, names[index]]))
    };
  });

  const className = (slug) => classNames()[slug] || slug;

  const [known, { mutate }] = createResource(
    () => `${character().provider}:${character().id}:${character().level}`,
    async (key) => {
      const [provider, id] = key.split(':');
      const result = await fetchCharacterSpells(appState.accessToken, { provider, id });
      return provider === 'dnd5' ? result.spells?.map(dnd5Entry) : result.spells;
    }
  );

  const staticSpells = createMemo(() => {
    const spells = character().formatted_static_spells || [];
    return classic() ? spells.map(dnd5Entry) : spells;
  });
  const staticIds = createMemo(() => new Set(staticSpells().map((entry) => entry.spell.id)));
  const category = (entry) => casters().includes(entry.prepared_by) ? entry.prepared_by : 'innate';
  const maxLevel = (slug) => character().spell_classes[slug]?.max_spell_level ?? character().available_spell_level ?? 0;

  const learned = createMemo(() => (known() || []).filter((entry) => {
    if (staticIds().has(entry.spell.id)) return false;
    return category(entry) === 'innate' || entry.ready_to_use || spellLevel(entry.spell) <= maxLevel(entry.prepared_by);
  }));
  const book = createMemo(() => [...learned(), ...staticSpells()]);
  const hasInnate = createMemo(() => book().some((entry) => category(entry) === 'innate'));
  const categories = createMemo(() => {
    if (studying() || hasInnate() || !casters().length) return [...casters(), 'innate'];
    return casters();
  });
  const categoryName = (slug) => slug === 'innate' ? i18n().innate : className(slug);
  const classOptions = createMemo(() => Object.fromEntries(categories().map((slug) => [slug, categoryName(slug)])));
  const active = createMemo(() => {
    if (categories().includes(selectedClass())) return selectedClass();
    if (studying() && casters().includes('wizard')) return 'wizard';
    return studying() || categories().length === 1 ? categories()[0] : '';
  });
  const canFilterPrepared = () => active()
    ? canPrepare(character(), active())
    : casters().some((slug) => canPrepare(character(), slug));
  const classFilter = () => active() !== 'innate' && character().spell_classes[active()]?.save_dc;
  const entries = createMemo(() => book().filter((entry) => !active() || category(entry) === active()));
  const abilities = createMemo(() => ({
    '': classFilter() ? i18n().default : i18n().unspecified,
    ...Object.fromEntries(['int', 'wis', 'cha'].map((key) => [key, localize(config.abilities[key].name, locale())]))
  }));

  const innateMaximum = createMemo(() => Math.max(
    character().available_spell_level ?? 0,
    ...book().filter((entry) => category(entry) === 'innate').map((entry) => spellLevel(entry.spell))
  ));
  const catalogMaximum = createMemo(() => Math.max(innateMaximum(), ...casters().map(maxLevel)));
  const [catalog] = createResource(
    () => studying() && `${character().provider}:${catalogMaximum()}`,
    async (key) => {
      const [provider, maximum] = key.split(':');
      const result = await fetchSpells(appState.accessToken, provider, maximum);
      return provider === 'dnd5' ? result.spells?.map(dnd5Spell) : result.spells;
    }
  );
  const busy = () => pending() || saving();
  const loading = () => known.loading || (studying() && catalog.loading);

  const learnedBySource = createMemo(() => new Map(learned().map((entry) => [`${category(entry)}:${entry.spell.id}`, entry])));
  const findEntry = (slug, spell) => learnedBySource().get(`${slug}:${spell.id}`);

  const stats = createMemo(() => {
    const info = character().spell_classes[active()];
    if (!info?.save_dc) return [];

    const prepared = entries().filter((entry) => entry.ready_to_use && !isArcanum(entry.prepared_by, entry.spell));
    const cantrips = prepared.filter((entry) => !spellLevel(entry.spell)).length;
    const items = [
      {
        name: i18n().attack,
        value: signed(info.attack_bonus),
        scenario: { provider: character().provider, command: '/check attack spell', title: i18n().attack, bonus: info.attack_bonus }
      },
      { name: i18n().dc, value: info.save_dc },
      { name: i18n().cantrips, value: `${cantrips} / ${info.cantrips_amount ?? 0}` }
    ];
    if (classic()) {
      const knownCount = entries().filter((entry) => spellLevel(entry.spell) && !isArcanum(active(), entry.spell)).length;
      items.push({
        name: i18n().known,
        value: info.spells_amount == null ? knownCount : `${knownCount} / ${info.spells_amount}`
      });
    }
    if (!studying() && canFilterPrepared()) {
      items.push({ name: i18n().prepared, value: `${prepared.length - cantrips} / ${info.prepared_spells_amount ?? 0}` });
    }
    return items;
  });

  const slots = () => active() === 'innate' ? {} : character().spells_slots || {};
  const levelOptions = createMemo(() => {
    const maximum = studying()
      ? (active() === 'innate' ? innateMaximum() : maxLevel(active()))
      : Math.max(0, ...Object.keys(slots()).map(Number), ...entries().map((entry) => spellLevel(entry.spell)));
    const cantrips = i18n().cantrips;
    return Object.fromEntries(Array.from({ length: maximum + 1 }, (_, level) => [level, level ? String(level) : cantrips]));
  });

  const level = () => Object.hasOwn(levelOptions(), requestedLevel()) ? requestedLevel() : '0';
  const matchesLevel = (spell) => spellLevel(spell) === Number(level());

  const availableTo = (slug, spell) => canLearn(character(), slug, spell)
    || (!classes()[slug] && findEntry(slug, spell));

  const eligible = (spell) => !classFilter() || includeOtherClasses() || availableTo(active(), spell);

  const sources = (spell) => {
    const classes = new Set(spell.origin_values || []);
    casters().filter((slug) => availableTo(slug, spell)).forEach((slug) => classes.add(slug));
    const names = [...classes].map(className);
    if (staticIds().has(spell.id)) names.push(i18n().alwaysPrepared);
    return names.join(', ');
  };

  const available = createMemo(() => {
    if (!studying()) return [];

    const query = search().trim().toLocaleLowerCase();
    return (catalog() || []).filter((spell) =>
      matchesLevel(spell) && spell.title.toLocaleLowerCase().includes(query) && eligible(spell)
    ).sort(sortSpells);
  });

  const displayed = createMemo(() => entries()
    .filter((entry) => matchesLevel(entry.spell) && (!onlyPrepared() || entry.ready_to_use || !canPrepare(character(), category(entry))))
    .sort((a, b) => sortSpells(a.spell, b.spell)));

  const save = async (request, apply) => {
    if (busy()) return;

    const target = character();
    setSaving(true);
    try {
      const result = await request(appState.accessToken, target);
      if (target.id === character().id) performResponse(result, () => apply(result));
    } finally {
      setSaving(false);
    }
  };

  const change = (entry, payload) => save(
    (token, target) => updateSpell(token, target, entry.id, payload),
    () => mutate((list) => list.map((item) => item.id === entry.id ? { ...item, ...payload } : item))
  );

  const toggle = (spell) => {
    const slug = active();
    const entry = findEntry(slug, spell);
    const spellAbility = ability() || null;
    const isClassic = classic();
    if (!entry) return save(
      (token, target) => learnSpell(token, target, spell.id, slug, spellAbility),
      (result) => mutate((list) => [...list, isClassic ? dnd5Entry(result.spell) : result.spell])
    );
    return save(
      (token, target) => forgetSpell(token, target, entry),
      () => mutate((list) => list.filter((item) => item.id !== entry.id))
    );
  };

  const preparationLabel = (entry) => {
    if (isArcanum(entry.prepared_by, entry.spell)) return i18n().arcanum;

    return spellLevel(entry.spell) ? i18n().prepare : i18n().selected;
  };

  const switchMode = () => batch(() => {
    setStudying(!studying());
    setIncludeOtherClasses(false);
    setSearch('');
    setAbility('');
  });

  const changeSlots = (rank, value) => update({
    spent_spell_slots: { ...character().spent_spell_slots, [rank]: value }
  });

  return (
    <section class="dnd-panel" aria-busy={loading()}>
      <Show when={categories().length > 1 || active() === 'innate'}>
        <ChoiceFilters
          label={categories().includes('innate') ? i18n().spellSource : i18n().castingClass}
          all={!studying() && categories().length > 1 && (hasInnate() ? i18n().all : i18n().allClasses)}
          options={classOptions()}
          value={active()}
          onSelect={setSelectedClass}
        />
      </Show>
      <Show when={stats().length}>
        <div class="dnd-spell-stats" classList={{ four: stats().length === 4, five: stats().length === 5 }}>
          <CharacterKeyStats raised items={stats()} onOpenRoll={props.onOpenRoll} />
        </div>
      </Show>
      <Show when={casters().length || character().main_class}>
        <div class="pathfinder-actions">
          <Button disabled={busy()} onClick={switchMode}>
            {studying() ? i18n().back : i18n().study}
          </Button>
          <Show when={studying() && classFilter()}>
            <Checkbox label={i18n().otherClasses} checked={includeOtherClasses()} onChange={setIncludeOtherClasses} />
          </Show>
          <Show when={!studying() && canFilterPrepared()}>
            <Checkbox label={i18n().onlyPrepared} checked={onlyPrepared()} onChange={setOnlyPrepared} />
          </Show>
        </div>
      </Show>
      <ChoiceFilters label={i18n().level} options={levelOptions()} value={level()} onSelect={setRequestedLevel} />
      <Show when={studying()}>
        <div class="dnd-spell-filters">
          <Input type="search" label={i18n().search} value={search()} onInput={setSearch} />
          <Select label={i18n().ability} options={abilities()} value={ability()} onChange={setAbility} />
        </div>
      </Show>
      <Show when={!studying() && classFilter()}>
        <PreparationHint character={character()} slug={active()} level={Number(level())} />
      </Show>
      <Show when={!studying() && slots()[level()] > 0}>
        <CharacterResourceSlots
          label={`${i18n().slots} · ${level()}`}
          value={character().spent_spell_slots?.[level()] || 0}
          maximum={slots()[level()]}
          onChange={busy() ? undefined : (value) => changeSlots(level(), value)}
        />
      </Show>
      <Show when={!loading()} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show when={studying()} fallback={
          <Show when={displayed().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <For each={displayed()}>
              {(entry) =>
                <SpellCard
                  spell={entry.spell}
                  entry={entry}
                  character={character()}
                  owner={categoryName(category(entry))}
                  onOpenRoll={props.onOpenRoll}
                  onSave={(notes) => change(entry, { notes })}
                  disabled={busy()}
                  actions={
                    <Show when={entry.id && canPrepare(character(), category(entry))}>
                      <div class="spell-card-actions dnd-spell-actions">
                        <Checkbox
                          label={preparationLabel(entry)}
                          checked={entry.ready_to_use}
                          disabled={busy()}
                          onChange={(value) => change(entry, { ready_to_use: value })}
                        />
                      </div>
                    </Show>
                  }
                />
              }
            </For>
          </Show>
        }>
          <Show when={available().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <For each={available()}>
              {(spell) =>
                <SpellCard
                  spell={spell}
                  character={character()}
                  owner={sources(spell)}
                  activeClass={active()}
                  actions={
                    <Show when={!staticIds().has(spell.id)}>
                      <div class="spell-card-actions dnd-spell-actions">
                        <Button
                          size="small"
                          variant={findEntry(active(), spell) ? 'secondary' : 'primary'}
                          disabled={busy()}
                          onClick={() => toggle(spell)}
                        >
                          {findEntry(active(), spell) ? i18n().forget : i18n().learn}
                        </Button>
                      </div>
                    </Show>
                  }
                />
              }
            </For>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
