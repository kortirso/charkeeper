import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { LevelChevron } from '../../../assets';
import { Button, Checkbox, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';

import { updateCharacterSkillsRequest } from './api';

const TRANSLATION = {
  en: {
    ability: 'Attribute',
    add: 'Add',
    cancel: 'Cancel',
    edit: 'Edit',
    expertise: 'Mastery',
    fluent: 'Fluent',
    languages: 'Languages',
    languagePoints: 'Language points',
    irreversible: 'Point conversion cannot be reversed.',
    rank: 'Rank',
    remove: 'Remove',
    save: 'Save',
    skillPoints: 'Skill points',
    skills: 'Skills',
    toLanguages: 'Convert to 2 language points',
    toTrades: 'Convert to 2 trade points',
    tradePoints: 'Trade points',
    trades: 'Trades'
  },
  ru: {
    ability: 'Характеристика',
    add: 'Добавить',
    cancel: 'Отмена',
    edit: 'Изменить',
    expertise: 'Мастерство',
    fluent: 'Свободно',
    languages: 'Языки',
    languagePoints: 'Очки языков',
    irreversible: 'Конвертацию очков нельзя отменить.',
    rank: 'Ранг',
    remove: 'Удалить',
    save: 'Сохранить',
    skillPoints: 'Очки навыков',
    skills: 'Навыки',
    toLanguages: 'Обменять на 2 очка языков',
    toTrades: 'Обменять на 2 очка ремёсел',
    tradePoints: 'Очки ремёсел',
    trades: 'Ремёсла'
  },
  es: {
    ability: 'Característica',
    add: 'Añadir',
    cancel: 'Cancelar',
    edit: 'Editar',
    expertise: 'Maestría',
    fluent: 'Fluido',
    languages: 'Idiomas',
    languagePoints: 'Puntos de idioma',
    irreversible: 'La conversión de puntos no se puede deshacer.',
    rank: 'Rango',
    remove: 'Eliminar',
    save: 'Guardar',
    skillPoints: 'Puntos de habilidad',
    skills: 'Habilidades',
    toLanguages: 'Convertir en 2 puntos de idioma',
    toTrades: 'Convertir en 2 puntos de oficio',
    tradePoints: 'Puntos de oficio',
    trades: 'Oficios'
  }
};

const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';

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

  const baseMaxRank = createMemo(() => Math.min(Math.floor(Number(props.character.level || 1) / 5) + 1, 5));
  const maxRank = (item) => Math.min(baseMaxRank() + (item.expertise ? 1 : 0), 5);
  const rankLabel = (item) => `${i18n().rank}: ${item.level}`;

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
    if (!name) return;

    batch(() => {
      setTrades([{ slug: name, name, ability: newTradeAbility(), level: 0, expertise: false, modifier: 0 }, ...trades()]);
      setTradeKnowledge({ ...tradeKnowledge(), [name]: newTradeAbility() });
      setNewTrade('');
    });
  };

  const addLanguage = () => {
    const name = newLanguage().trim();
    if (!name) return;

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

  const openRoll = (item) => props.onOpenRoll({
    provider: 'dc20', command: `/check skill "${item.slug}"`, title: item.name, bonus: item.modifier, maxAdvantage: 10
  });

  const renderGroup = (title, items, setter, removable = false) => (
    <div class="character-skill-group">
      <h3>{title}</h3>
      <div class="character-skills-grid">
        <For each={items()}>
          {(item) =>
            <article class="character-skill" classList={{ 'character-skill-trained': item.level > 0 }}>
              <Show
                when={editing()}
                fallback={
                  <button type="button" class="character-skill-roll" onClick={() => openRoll(item)}>
                    <span class="character-skill-rank" role="img" aria-label={rankLabel(item)} title={rankLabel(item)}>
                      <LevelChevron size={item.level} />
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
                    <Checkbox label={i18n().expertise} checked={item.expertise} onChange={() => toggleExpertise(setter, items, item.slug)} />
                  </div>
                  <Show when={removable && Object.prototype.hasOwnProperty.call(tradeKnowledge(), item.slug)}>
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

  const languageBonus = () => Math.max(props.character.modified_abilities?.int || 0, props.character.modified_abilities?.cha || 0);

  return (
    <section class="character-stat-section character-skills-section">
      <div class="character-stat-heading">
        <div><h2>{i18n().skills}</h2></div>
        <Show
          when={editing()}
          fallback={<Button size="small" variant="ghost" onClick={() => setEditing(true)}>{i18n().edit}</Button>}
        >
          <div class="character-stat-edit-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={() => { reset(); setEditing(false); }}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={saveChanges}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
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
      {renderGroup(i18n().skills, skills, setSkills)}
      {renderGroup(i18n().trades, trades, setTrades, true)}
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
                  when={editing()}
                  fallback={
                    <button type="button" class="character-skill-roll" disabled={level !== 1} onClick={() => level === 1 && props.onOpenRoll({ provider: 'dc20', command: `/check language "${name}"`, title: name, bonus: languageBonus(), maxAdvantage: 10 })}>
                      <span class="character-skill-rank">{level}</span><span class="character-skill-name">{name}</span><strong>{level === 2 ? i18n().fluent : level === 1 ? signed(languageBonus()) : '—'}</strong>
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
