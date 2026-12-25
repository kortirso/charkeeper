import { createMemo, For } from 'solid-js';

import {
  CharacterHealth, CharacterResourceBar, CharacterResourceSection, RestButton, CharacterKeyStats
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, signed } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    bloodied: 'Bloodied',
    dead: 'Dead',
    deathsDoor: "Death's Door",
    decrease: 'Decrease',
    grit: 'Grit',
    healthy: 'Healthy',
    increase: 'Increase',
    mana: 'Mana',
    rest: 'Rest points',
    wellBloodied: 'Well-Bloodied',
    areaDefense: 'Area defense',
    attack: 'Attack',
    climbSpeed: 'Climb speed',
    combatMastery: 'Combat mastery',
    flightSpeed: 'Flight speed',
    glideSpeed: 'Glide speed',
    startingMovement: 'Starting movement',
    stamina: 'Stamina',
    tier: 'Tier',
    spendLimit: 'Spend limit',
    martialCheck: 'Martial',
    precisionDefense: 'Precision defense',
    speed: 'Speed',
    spellCheck: 'Spell',
    swimSpeed: 'Swim speed',
    saveDc: 'Save DC'
  },
  ru: {
    bloodied: 'Ранен',
    dead: 'Мёртв',
    deathsDoor: 'При смерти',
    decrease: 'Уменьшить',
    grit: 'Очки решимости',
    healthy: 'Здоров',
    increase: 'Увеличить',
    mana: 'Мана',
    rest: 'Очки отдыха',
    wellBloodied: 'Тяжело ранен',
    areaDefense: 'Площадная защита',
    attack: 'Атака',
    climbSpeed: 'Скорость лазания',
    combatMastery: 'Боевое мастерство',
    flightSpeed: 'Скорость полёта',
    glideSpeed: 'Скорость планирования',
    startingMovement: 'Стартовое движение',
    stamina: 'Выносливость',
    tier: 'Ступень',
    spendLimit: 'Лимит расхода',
    martialCheck: 'Проверка ближнего боя',
    precisionDefense: 'Точечная защита',
    speed: 'Скорость',
    spellCheck: 'Проверка заклинания',
    swimSpeed: 'Скорость плавания',
    saveDc: 'СЛ спаса'
  },
  es: {
    bloodied: 'Sangrando',
    dead: 'Muerto',
    deathsDoor: 'A punto de morir',
    decrease: 'Reducir',
    grit: 'Puntos de temple',
    healthy: 'Saludable',
    increase: 'Aumentar',
    mana: 'Maná',
    rest: 'Puntos de descanso',
    wellBloodied: 'Desangrado',
    areaDefense: 'Defensa de área',
    attack: 'Ataque',
    climbSpeed: 'Velocidad de trepar',
    combatMastery: 'Maestría de combate',
    flightSpeed: 'Velocidad de vuelo',
    glideSpeed: 'Velocidad de planeo',
    startingMovement: 'Movimiento inicial',
    stamina: 'Aguante',
    tier: 'Grado',
    spendLimit: 'Límite de gasto',
    martialCheck: 'Marcial',
    precisionDefense: 'Defensa de precisión',
    speed: 'Velocidad',
    spellCheck: 'Conjuro',
    swimSpeed: 'Velocidad de nado',
    saveDc: 'CD de salvación'
  }
};

export const Dc20Resources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};

  const rollableStat = (name, value, command) => ({
    name,
    value: signed(value),
    scenario: { provider: 'dc20', command, title: name, bonus: value, maxAdvantage: 10 }
  });

  const speeds = createMemo(() => props.character.speeds || {});
  const additionalSpeeds = createMemo(() => Object.entries(speeds())
    .filter(([slug]) => slug !== 'ground')
    .map(([slug, value]) => `${{
      swim: i18n().swimSpeed,
      climb: i18n().climbSpeed,
      flight: i18n().flightSpeed,
      glide: i18n().glideSpeed
    }[slug] || slug} ${value}`)
    .join(' · '));

  const keyStats = createMemo(() => [
    { name: i18n().combatMastery, value: props.character.combat_mastery },
    { name: i18n().precisionDefense, value: props.character.precision_defense?.default },
    { name: i18n().areaDefense, value: props.character.area_defense?.default },
    { name: i18n().saveDc, value: props.character.save_dc },
    { name: i18n().startingMovement, value: props.character.starting_movement },
    { name: i18n().tier, value: props.character.tier },
    { name: i18n().speed, value: speeds().ground, detail: additionalSpeeds() },
    rollableStat(i18n().attack, props.character.attack, '/check attack self'),
    rollableStat(i18n().spellCheck, props.character.spell_check, '/check attack self'),
    rollableStat(i18n().martialCheck, props.character.martial_check, '/check attack self')
  ]);

  const healthStatus = createMemo(() => {
    const { current, bloodied, well_bloodied, death_threshold } = health();
    if (current == null) return;

    const total = Number(current);
    if (total > bloodied) return i18n().healthy;
    if (total > well_bloodied) return i18n().bloodied;
    if (total > 0) return i18n().wellBloodied;
    if (total > death_threshold) return i18n().deathsDoor;

    return i18n().dead;
  });

  const resources = () => [
    ['stamina_points', i18n().stamina, props.character.stamina_points, props.character.stamina_spend_limit],
    ['mana_points', i18n().mana, props.character.mana_points, props.character.mana_spend_limit],
    ['rest_points', i18n().rest, props.character.rest_points],
    ['grit_points', i18n().grit, props.character.grit_points]
  ].filter(([, , values]) => values && values.max > 0);

  const updateResource = async (slug, payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, { [slug]: payload });
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
      }
    );
  };

  const damageHealth = (amount) => {
    const temporary = Number(health().temp || 0);
    const absorbed = Math.min(temporary, amount);
    const deathThreshold = Number(health().death_threshold || 0);

    return updateResource('health', {
      ...health(),
      current: Math.max(props.character.wild_form ? -Infinity : deathThreshold, Number(health().current || 0) - (amount - absorbed)),
      temp: temporary - absorbed
    });
  };

  const healHealth = (amount) => {
    const healing = Math.max(0, amount - (props.character.conditions_v2?.doomed || 0));
    const total = Number(health().current || 0) + healing;
    return updateResource('health', {
      ...health(),
      current: props.character.wild_form ? total : Math.min(Number(health().max || 0), total)
    });
  };

  const changeTemporaryHealth = (direction) => updateResource('health', {
    ...health(),
    temp: Math.max(0, Number(health().temp || 0) + direction)
  });

  const changeResource = (slug, direction) => {
    const resource = props.character[slug];

    return updateResource(slug, {
      ...resource,
      current: Math.min(Number(resource.max), Math.max(0, Number(resource.current) + direction))
    });
  };

  return (
    <section class="character-health-resources">
      <CharacterKeyStats raised items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        temporary={health().temp}
        status={healthStatus()}
        onDamage={damageHealth}
        onHeal={props.character.wild_form || Number(health().current || 0) < Number(health().max || 0) ? healHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection>
        <For each={resources()}>
          {([slug, label, values, limit]) =>
            <CharacterResourceBar
              label={limit ? `${label} · ${i18n().spendLimit}: ${limit}` : label}
              value={values.current}
              maximum={values.max}
              decreaseLabel={i18n().decrease}
              increaseLabel={i18n().increase}
              onDecrease={values.current > 0 ? () => changeResource(slug, -1) : undefined}
              onIncrease={values.current < values.max ? () => changeResource(slug, 1) : undefined}
            />
          }
        </For>
      </CharacterResourceSection>
    </section>
  );
};
