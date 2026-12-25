import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { LevelChevron } from '../../../assets';
import { Button, Checkbox, Input, Select, SectionEditActions, SectionHeading } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, sortByName, translate, signed } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    add: 'Add',
    expertise: 'Mastery',
    fluent: 'Fluent',
    languages: 'Languages',
    common: 'Common',
    languagePoints: 'Language points',
    irreversible: 'Point conversion cannot be reversed.',
    rank: 'Rank',
    remove: 'Remove',
    skillPoints: 'Skill points',
    skills: 'Skills',
    toLanguages: 'Convert to 2 language points',
    toTrades: 'Convert to 2 trade points',
    tradePoints: 'Trade points',
    trades: 'Trades'
  },
  ru: {
    add: 'Добавить',
    expertise: 'Мастерство',
    fluent: 'Свободно',
    languages: 'Языки',
    common: 'Общий',
    languagePoints: 'Очки языков',
    irreversible: 'Конвертацию очков нельзя отменить.',
    rank: 'Ранг',
    remove: 'Удалить',
    skillPoints: 'Очки навыков',
    skills: 'Навыки',
    toLanguages: 'Обменять на 2 очка языков',
    toTrades: 'Обменять на 2 очка ремёсел',
    tradePoints: 'Очки ремёсел',
    trades: 'Ремёсла'
  },
  es: {
    add: 'Añadir',
    expertise: 'Maestría',
    fluent: 'Fluido',
    languages: 'Idiomas',
    common: 'Común',
    languagePoints: 'Puntos de idioma',
    irreversible: 'La conversión de puntos no se puede deshacer.',
    rank: 'Rango',
    remove: 'Eliminar',
    skillPoints: 'Puntos de habilidad',
    skills: 'Habilidades',
    toLanguages: 'Convertir en 2 puntos de idioma',
    toTrades: 'Convertir en 2 puntos de oficio',
    tradePoints: 'Puntos de oficio',
    trades: 'Oficios'
  }
};

export const Dc20Skills = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [skills, setSkills] = createSignal([]);
  const [trades, setTrades] = createSignal([]);
  const [tradeKnowledge, setTradeKnowledge] = createSignal({});
  const [languages, setLanguages] = createSignal({});
  const [points, setPoints] = createSignal({});
  const [newTrade, setNewTrade] = createSignal('');
  const [newTradeAbility, setNewTradeAbility] = createSignal('mig');
  const [newLanguage, setNewLanguage] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const baseMaxRank = createMemo(() => props.character.tier);
  const maxRank = (item) => Math.min(baseMaxRank() + (item.class_expertise || item.expertise ? 1 : 0), 5);
  const effectiveRank = (item) => item.level + (item.temporary_rank || 0);
  const rankLabel = (item) => `${i18n().rank}: ${effectiveRank(item)}`;

  const reset = () => batch(() => {
    setSkills((props.character.skills || []).map((item) => ({ ...item })));
    setTrades((props.character.trades || []).map((item) => ({ ...item })));
    setTradeKnowledge({ ...(props.character.trade_knowledge || {}) });
    setLanguages({ ...(props.character.language_levels || {}) });
    setPoints({
      skill: Number(props.character.skill_points || 0),
      skillExpertise: Number(props.character.skill_expertise_points || 0),
      trade: Number(props.character.trade_points || 0),
      tradeExpertise: Number(props.character.trade_expertise_points || 0),
      language: Number(props.character.language_points || 0)
    });
  });

  createEffect(() => {
    props.character.id;
    if (!editing()) reset();
  });

  const updateRank = (setter, items, slug, direction) => setter(items().map((item) => (
    item.slug === slug ? { ...item, level: Math.min(Math.max(Number(item.level) + direction, 0), maxRank(item)) } : item
  )));

  const toggleExpertise = (setter, items, slug) => setter(items().map((item) => {
    if (item.slug !== slug) return item;

    const nextItem = { ...item, expertise: !item.expertise };
    return { ...nextItem, level: Math.min(nextItem.level, maxRank(nextItem)) };
  }));

  const addTrade = () => {
    const name = newTrade().trim();
    if (!name || trades().some((item) => item.slug === name)) return;

    batch(() => {
      setTrades([{ slug: name, name, ability: newTradeAbility(), level: 0, expertise: false, modifier: 0 }, ...trades()]);
      setTradeKnowledge({ ...tradeKnowledge(), [name]: newTradeAbility() });
      setNewTrade('');
    });
  };

  const addLanguage = () => {
    const name = newLanguage().trim();
    if (!name || Object.hasOwn(languages(), name)) return;

    batch(() => {
      setLanguages({ ...languages(), [name]: 0 });
      setNewLanguage('');
    });
  };

  const removeTrade = (slug) => {
    const knowledge = { ...tradeKnowledge() };
    delete knowledge[slug];

    batch(() => {
      setTrades(trades().filter((item) => item.slug !== slug));
      setTradeKnowledge(knowledge);
    });
  };

  const removeLanguage = (name) => {
    const values = { ...languages() };
    delete values[name];
    setLanguages(values);
  };

  const convertPoints = async (source, target, payloadFor) => {
    if (points()[source] <= 0 || pending()) return;

    const nextPoints = { ...points(), [source]: points()[source] - 1, [target]: points()[target] + 2 };

    setPending(true);
    const result = await updateCharacterSkillsRequest(appState.accessToken, 'dc20', props.character.id, payloadFor(nextPoints));
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          setPoints(nextPoints);
          props.onSaved(result.character);
        });
      }
    );
    setPending(false);
  };

  const convertSkillPoint = () => convertPoints('skill', 'trade', (values) => ({
    skill_points: values.skill,
    trade_points: values.trade
  }));

  const convertTradePoint = () => convertPoints('trade', 'language', (values) => ({
    trade_points: values.trade,
    language_points: values.language
  }));

  const cancelEditing = () => {
    reset();
    setEditing(false);
  };

  const saveChanges = async () => {
    setPending(true);
    const levels = (items) => items.reduce((result, item) => ({ ...result, [item.slug]: item.level }), {});
    const expertise = (items) => items.filter((item) => item.expertise).map((item) => item.slug);
    const result = await updateCharacterSkillsRequest(appState.accessToken, 'dc20', props.character.id, {
      skill_levels: levels(skills()),
      skill_expertise: expertise(skills()),
      trade_levels: levels(trades()),
      trade_expertise: expertise(trades()),
      trade_knowledge: tradeKnowledge(),
      language_levels: languages()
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

  const openRoll = (item, type) => props.onOpenRoll({
    provider: 'dc20', command: `/check ${type} ${JSON.stringify(item.slug)}`, title: item.name, bonus: item.modifier,
    initialAdvantage: item.advantage, maxAdvantage: 10
  });

  const renderGroup = (items, setter, type) => (
    <div class="character-skill-group">
      <Show when={type === 'trade'}><h3>{i18n().trades}</h3></Show>
      <div class="character-skills-grid">
        <For each={sortByName(items(), locale())}>
          {(item) =>
            <article class="character-skill" classList={{ 'character-skill-trained': effectiveRank(item) > 0 }}>
              <Show
                when={editing()}
                fallback={
                  <button type="button" class="character-skill-roll" onClick={() => openRoll(item, type)}>
                    <span class="character-skill-rank" role="img" aria-label={rankLabel(item)} title={rankLabel(item)}>
                      <LevelChevron size={effectiveRank(item)} />
                    </span>
                    <span class="character-skill-ability">{item.ability}</span>
                    <span class="character-skill-name">{item.name}</span><strong>{signed(item.modifier)}</strong>
                  </button>
                }
              >
                <div class="character-skill-editor">
                  <span class="character-skill-name">{item.name}</span>
                  <div class="character-skill-rank-controls">
                    <button type="button" disabled={item.level === 0} onClick={() => updateRank(setter, items, item.slug, -1)}>−</button>
                    <strong>{item.level}</strong>
                    <button type="button" disabled={item.level >= maxRank(item)} onClick={() => updateRank(setter, items, item.slug, 1)}>+</button>
                    <Checkbox
                      label={i18n().expertise}
                      checked={item.class_expertise || item.expertise}
                      disabled={item.class_expertise && !item.expertise}
                      onChange={() => toggleExpertise(setter, items, item.slug)}
                    />
                  </div>
                  <Show when={type === 'trade' && Object.prototype.hasOwnProperty.call(tradeKnowledge(), item.slug)}>
                    <Button size="small" variant="danger" onClick={() => removeTrade(item.slug)}>{i18n().remove}</Button>
                  </Show>
                </div>
              </Show>
            </article>
          }
        </For>
      </div>
    </div>
  );

  const languageBonus = () => Math.max(
    props.character.modified_abilities?.int || 0, props.character.modified_abilities?.cha || 0
  ) - (props.character.conditions_v2?.exhaustion || 0);

  const openLanguageRoll = (name, level) => {
    if (level !== 1) return;

    props.onOpenRoll({
      provider: 'dc20',
      command: `/check language ${JSON.stringify(name)}`,
      title: name,
      bonus: languageBonus(),
      initialAdvantage: -props.character.equipment_penalty,
      maxAdvantage: 10
    });
  };

  return (
    <section class="character-stat-section character-skills-section">
      <SectionHeading title={i18n().skills} variant="stat">
        <SectionEditActions
          editing={editing()}
          pending={pending()}
          onEdit={() => setEditing(true)}
          onCancel={cancelEditing}
          onSave={saveChanges}
        />
      </SectionHeading>
      <Show when={editing()}>
        <div class="character-skill-converters">
          <div class="character-skill-converter">
            <div>
              <strong>{i18n().skillPoints}: {points().skill}</strong>
              <span>{i18n().expertise}: {points().skillExpertise}</span>
            </div>
            <Button size="small" variant="secondary" disabled={pending() || points().skill <= 0} onClick={convertSkillPoint}>{i18n().toTrades}</Button>
          </div>
          <div class="character-skill-converter">
            <div>
              <strong>{i18n().tradePoints}: {points().trade}</strong>
              <span>{i18n().expertise}: {points().tradeExpertise}</span>
            </div>
            <Button size="small" variant="secondary" disabled={pending() || points().trade <= 0} onClick={convertTradePoint}>{i18n().toLanguages}</Button>
          </div>
          <div class="character-skill-converter character-skill-converter-static">
            <strong>{i18n().languagePoints}: {points().language}</strong>
          </div>
          <p class="character-skill-converter-warning">{i18n().irreversible}</p>
        </div>
      </Show>
      {renderGroup(skills, setSkills, 'skill')}
      {renderGroup(trades, setTrades, 'trade')}
      <Show when={editing()}>
        <div class="character-skill-add">
          <Input value={newTrade()} onInput={setNewTrade} />
          <Select options={translate(props.config.abilities, locale())} selectedValue={newTradeAbility()} onSelect={setNewTradeAbility} />
          <Button size="small" variant="secondary" onClick={addTrade}>{i18n().add}</Button>
        </div>
      </Show>
      <div class="character-skill-group">
        <h3>{i18n().languages}</h3>
        <div class="character-skills-grid">
          <For each={Object.entries(languages())}>
            {([name, level]) =>
              <article class="character-skill" classList={{ 'character-skill-trained': level > 0 }}>
                <Show
                  when={editing() && !(name === 'common' && level === 2)}
                  fallback={
                    <button type="button" class="character-skill-roll" disabled={level !== 1} onClick={() => openLanguageRoll(name, level)}>
                      <span class="character-skill-rank">{level}</span><span class="character-skill-name">{name === 'common' ? i18n().common : name}</span><strong>{level === 2 ? i18n().fluent : level === 1 ? signed(languageBonus()) : '—'}</strong>
                    </button>
                  }
                >
                  <div class="character-skill-editor">
                    <span class="character-skill-name">{name}</span>
                    <div class="character-skill-rank-controls">
                      <button type="button" disabled={level === 0} onClick={() => setLanguages({ ...languages(), [name]: level - 1 })}>−</button>
                      <strong>{level}</strong>
                      <button type="button" disabled={level === 2} onClick={() => setLanguages({ ...languages(), [name]: level + 1 })}>+</button>
                    </div>
                    <Button size="small" variant="danger" onClick={() => removeLanguage(name)}>{i18n().remove}</Button>
                  </div>
                </Show>
              </article>
            }
          </For>
        </div>
      </div>
      <Show when={editing()}>
        <div class="character-skill-add">
          <Input value={newLanguage()} onInput={setNewLanguage} />
          <Button size="small" variant="secondary" onClick={addLanguage}>{i18n().add}</Button>
        </div>
      </Show>
    </section>
  );
};
