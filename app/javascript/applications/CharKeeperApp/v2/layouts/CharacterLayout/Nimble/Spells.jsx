import { createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { Button, CharacterResourceBar } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { apiRequest, localize, options, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    dc: 'Save DC',
    mana: 'Mana',
    spend: 'Spend',
    restore: 'Restore',
    known: 'Available spells',
    catalog: 'Learn spells',
    school: 'School',
    allSchools: 'All schools',
    allTypes: 'All types',
    type: 'Spell type',
    combat: 'Combat',
    utility: 'Utility',
    tier: 'Tier',
    cantrip: 'Cantrip',
    range: 'Range',
    actions: 'Actions',
    minutes: 'Minutes',
    hours: 'Hours',
    learn: 'Learn',
    forget: 'Forget',
    roll: 'Roll',
    empty: 'No matching spells.',
    loading: 'Loading spells…',
    retry: 'Retry'
  },
  ru: {
    dc: 'УС спасброска',
    mana: 'Мана',
    spend: 'Потратить',
    restore: 'Восстановить',
    known: 'Доступные заклинания',
    catalog: 'Изучить заклинания',
    school: 'Школа',
    allSchools: 'Все школы',
    allTypes: 'Все типы',
    type: 'Тип заклинания',
    combat: 'Боевые',
    utility: 'Вспомогательные',
    tier: 'Круг',
    cantrip: 'Заговор',
    range: 'Дальность',
    actions: 'Действия',
    minutes: 'Минуты',
    hours: 'Часы',
    learn: 'Изучить',
    forget: 'Забыть',
    roll: 'Бросить',
    empty: 'Нет заклинаний с такими фильтрами.',
    loading: 'Загружаем заклинания…',
    retry: 'Повторить'
  },
  es: {
    dc: 'CD de salvación',
    mana: 'Maná',
    spend: 'Gastar',
    restore: 'Restaurar',
    known: 'Conjuros disponibles',
    catalog: 'Aprender conjuros',
    school: 'Escuela',
    allSchools: 'Todas las escuelas',
    allTypes: 'Todos los tipos',
    type: 'Tipo de conjuro',
    combat: 'Combate',
    utility: 'Utilidad',
    tier: 'Círculo',
    cantrip: 'Truco',
    range: 'Alcance',
    actions: 'Acciones',
    minutes: 'Minutos',
    hours: 'Horas',
    learn: 'Aprender',
    forget: 'Olvidar',
    roll: 'Tirar',
    empty: 'No hay conjuros que coincidan.',
    loading: 'Cargando conjuros…',
    retry: 'Reintentar'
  }
};

const isUtility = (spell) => spell.origin === 'utility_spell';

export const NimbleSpells = (props) => {
  const [browsing, setBrowsing] = createSignal(false);
  const [school, setSchool] = createSignal('all');
  const [type, setType] = createSignal('all');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const [catalog, { refetch }] = createResource(
    () => browsing() && locale(),
    async () => {
      const result = await apiRequest({
        url: '/frontend/nimble/spells.json',
        options: options('GET', appState.accessToken)
      });
      return result?.spells || null;
    }
  );

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const learned = () => props.character.learned_spells || {};
  const isLearned = (spell) => learned()[spell.origin_value]?.includes(spell.slug);
  const schoolName = (slug) => localize(config.schools[slug]?.name || {}, locale()) || slug;
  const maxMana = () => Math.max(Number(props.character.mana_max || 0), 0);
  const spent = () => Math.max(Number(props.character.mana_spent || 0), 0);

  const available = createMemo(() => {
    if (!browsing()) return props.character.spells || [];

    const schools = props.character.schools || [];
    return (catalog() || []).filter((spell) => isLearned(spell) || (
      !spell.origin_values?.length && !spell.info.secret && !spell.info.retired
      && (isUtility(spell) || !schools.includes(spell.origin_value))
    ));
  });

  const schoolOptions = createMemo(() => {
    const schools = new Set(available().map((spell) => spell.origin_value).filter(Boolean));
    const ordered = [...new Set([...Object.keys(config.schools), ...schools])].filter((slug) => schools.has(slug));

    return [{ slug: 'all', name: i18n().allSchools }, ...ordered.map((slug) => ({ slug, name: schoolName(slug) }))];
  });

  const activeSchool = () => schoolOptions().some((option) => option.slug === school()) ? school() : 'all';
  const typeOptions = createMemo(() => [
    { slug: 'all', name: i18n().allTypes },
    { slug: 'combat', name: i18n().combat },
    { slug: 'utility', name: i18n().utility }
  ]);

  const spells = createMemo(() => available().filter((spell) =>
    (activeSchool() === 'all' || spell.origin_value === activeSchool())
    && (type() === 'all' || isUtility(spell) === (type() === 'utility'))
  ).sort((first, second) => first.info.level - second.info.level || first.title.localeCompare(second.title, locale().split('-')[0])));

  const spellDetails = (spell) => {
    const [duration, unit] = String(spell.info.time || '').split(',');
    const timeLabel = { a: i18n().actions, m: i18n().minutes, h: i18n().hours }[unit];
    const range = Number(spell.range ?? spell.info.range);
    return [
      schoolName(spell.origin_value),
      spell.info.level === 0 ? i18n().cantrip : `${i18n().tier} ${spell.info.level}`,
      isUtility(spell) && i18n().utility,
      timeLabel && `${timeLabel} ${duration}`,
      range > 0 && `${i18n().range} ${range}`
    ].filter(Boolean).join(' · ');
  };

  const canLearn = (spell) => !spell.info.secret && !spell.info.retired
    && (isUtility(spell) || spell.info.level <= props.character.spell_level);

  const save = async (payload) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await updateCharacterAttributesRequest(appState.accessToken, 'nimble', props.character.id, payload);
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          props.onReplaceCharacter(result.character);
        }
      );
    } finally {
      setPending(false);
    }
  };

  const toggleSpell = (spell) => {
    const current = learned()[spell.origin_value] || [];
    const updated = isLearned(spell) ? current.filter((slug) => slug !== spell.slug) : [...current, spell.slug];
    return save({ learned_spells: { ...learned(), [spell.origin_value]: updated } });
  };

  const openRoll = (spell) => {
    const attack = spell.info.roll_type === 'attack' || (
      !spell.info.roll_type && spell.info.target !== 'aoe' && !/^\d*d(?:44|66|88)$/.test(spell.damage)
    );

    props.onOpenRoll({
      kind: 'attack',
      provider: 'nimble',
      title: spell.title,
      dice: spell.damage,
      bonus: Number(spell.damage_bonus || 0),
      initialAdvantage: spell.info.advantage ? 1 : 0,
      critable: attack && spell.info.critable !== false,
      canMiss: attack && spell.info.can_miss !== false,
      vicious: spell.info.vicious ?? spell.slug === 'razor_wind'
    });
  };

  const toggleCatalog = () => {
    setSchool('all');
    setType('all');
    setBrowsing(!browsing());
  };

  return (
    <section class="domain-cards-v2">
      <div class="domain-card-summary nimble-spell-summary">
        <div>
          <span>{i18n().dc}</span>
          <strong>{props.character.save_dc ?? '—'}</strong>
        </div>
        <CharacterResourceBar
          label={i18n().mana}
          value={Math.max(maxMana() - spent(), 0)}
          maximum={maxMana()}
          controls={maxMana() > 0}
          decreaseLabel={i18n().spend}
          increaseLabel={i18n().restore}
          onDecrease={!pending() && spent() < maxMana() ? () => save({ mana_spent: spent() + 1 }) : undefined}
          onIncrease={!pending() && spent() > 0 ? () => save({ mana_spent: spent() - 1 }) : undefined}
        />
      </div>
      <div class="domain-card-toolbar">
        <h2>{browsing() ? i18n().catalog : i18n().known}</h2>
        <Button size="small" variant="secondary" onClick={toggleCatalog}>{browsing() ? i18n().known : i18n().catalog}</Button>
      </div>
      <div class="domain-filter-list" role="group" aria-label={i18n().school}>
        <For each={schoolOptions()}>
          {(option) =>
            <button
              type="button"
              class="domain-filter"
              classList={{ active: activeSchool() === option.slug, available: browsing() && props.character.schools?.includes(option.slug) }}
              aria-pressed={activeSchool() === option.slug}
              onClick={() => setSchool(option.slug)}
            >{option.name}</button>
          }
        </For>
      </div>
      <Show when={browsing()}>
        <div class="domain-filter-list" role="group" aria-label={i18n().type}>
          <For each={typeOptions()}>
            {(option) =>
              <button
                type="button"
                class="domain-filter"
                classList={{ active: type() === option.slug }}
                aria-pressed={type() === option.slug}
                onClick={() => setType(option.slug)}
              >{option.name}</button>
            }
          </For>
        </div>
      </Show>
      <Show when={!browsing() || !catalog.loading} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show when={!browsing() || catalog() !== null} fallback={
          <div class="domain-card-toolbar">
            <p role="alert">{i18n().loadError}</p>
            <Button size="small" variant="secondary" onClick={() => refetch()}>{i18n().retry}</Button>
          </div>
        }>
          <div class="domain-card-list">
            <For each={spells()} fallback={<p class="leveling-hint">{i18n().empty}</p>}>
              {(spell) =>
                <article class="domain-card-v2" classList={{ learned: isLearned(spell) }}>
                  <header class="domain-card-heading">
                    <div>
                      <strong>{spell.title}</strong>
                      <small>{spellDetails(spell)}</small>
                    </div>
                    <Show when={browsing()} fallback={
                      <Show when={spell.info.roll_type !== 'text' && typeof spell.damage === 'string' && /^\d*d\d+$/.test(spell.damage)}>
                        <Button size="small" variant="secondary" onClick={() => openRoll(spell)}>
                          {i18n().roll} {spell.damage}{spell.damage_bonus > 0 ? `+${spell.damage_bonus}` : spell.damage_bonus || ''}
                        </Button>
                      </Show>
                    }>
                      <Button size="small" variant="secondary" disabled={pending() || (!isLearned(spell) && !canLearn(spell))} onClick={() => toggleSpell(spell)}>
                        {isLearned(spell) ? i18n().forget : i18n().learn}
                      </Button>
                    </Show>
                  </header>
                  <div class="domain-card-description" innerHTML={spell.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                </article>
              }
            </For>
          </div>
        </Show>
      </Show>
    </section>
  );
};
