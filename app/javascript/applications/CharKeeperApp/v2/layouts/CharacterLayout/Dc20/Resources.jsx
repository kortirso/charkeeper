import { createMemo, createSignal, For, Show } from 'solid-js';

import {
  Button, Checkbox, DisclosureCard, Select, CharacterHealth, CharacterResourceBar, CharacterResourceSection, RestButton, CharacterKeyStats
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, signed } from '../../../helpers';
import config from '../../../data/dc20.json';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    size: 'Size',
    breath: 'Breath',
    visions: { dark: 'Darkvision', blind: 'Blindsight', true: 'Truesight', tremor: 'Tremorsense', heat: 'Heatvision' },
    deathSave: 'Death save · DC 10',
    doorRule: 'Lose {ap} AP while at 0 HP or below. Roll at the start of each turn or every 12 seconds outside combat.',
    saveResults: 'On 15+ heal 1 HP. A natural 20 restores you to 1 HP. On failure add 1 Bleeding, or 2 if you fail by 5 or more. On a natural 1 also fall unconscious.',
    threshold: 'Death threshold',
    bleeding: 'Bleeding',
    bleedDamage: 'Take start-of-turn damage',
    bleedSpend: 'Healing to spend on Bleeding',
    patch: 'For 1 AP make a DC 10 Survival check. Remove 1 stack on failure, 2 on success and 1 more for every 5 above 10.',
    kit: 'Survival Kit',
    kitUse: 'Limit the next heal to Bloodied',
    kitRule: 'Spend 1 AP and one of 5 uses. A DC 10 Survival check heals 1 HP on success and 1 more per 5 above 10. Enter the healing amount above. Track uses manually.',
    healingPenalty: 'Healing penalty',
    exhaustion: 'Exhaustion',
    trueFormDamage: 'Damage natural form',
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
    burrowSpeed: 'Burrow speed',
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
    size: 'Размер',
    breath: 'Задержка дыхания',
    visions: { dark: 'Тёмное зрение', blind: 'Слепое зрение', true: 'Истинное зрение', tremor: 'Чувство вибрации', heat: 'Тепловое зрение' },
    deathSave: 'Спасбросок смерти · СЛ 10',
    doorRule: 'При 0 ОЗ и ниже текущие и максимальные ОД снижаются на {ap}. Бросайте в начале каждого хода или раз в 12 секунд вне боя.',
    saveResults: 'При 15+ восстановите 1 ОЗ. При натуральной 20 установите 1 ОЗ. Провал даёт 1 уровень кровотечения, провал на 5 и более даёт 2. При натуральной 1 вы также теряете сознание.',
    threshold: 'Порог смерти',
    bleeding: 'Кровотечение',
    bleedDamage: 'Получить урон в начале хода',
    bleedSpend: 'Сколько ОЗ лечения потратить на кровотечение',
    patch: 'За 1 ОД пройдите проверку выживания со СЛ 10. Снимите 1 уровень при провале, 2 при успехе и ещё 1 за каждые 5 сверх СЛ.',
    kit: 'Набор выживания',
    kitUse: 'Ограничить следующее лечение порогом ранения',
    kitRule: 'Потратьте 1 ОД и одно из 5 применений. Успешная проверка выживания со СЛ 10 восстанавливает 1 ОЗ и ещё 1 за каждые 5 сверх СЛ. Введите сумму лечения выше. Расход применений отмечайте вручную.',
    healingPenalty: 'Штраф к лечению',
    exhaustion: 'Истощение',
    trueFormDamage: 'Нанести урон обычной форме',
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
    burrowSpeed: 'Скорость рытья',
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
    size: 'Tamaño',
    breath: 'Aliento',
    visions: { dark: 'Visión en la oscuridad', blind: 'Visión ciega', true: 'Visión verdadera', tremor: 'Sentido sísmico', heat: 'Visión térmica' },
    deathSave: 'Salvación de muerte · CD 10',
    doorRule: 'Con 0 PG o menos, pierdes {ap} PA actuales y máximos. Tira al inicio de cada turno o cada 12 segundos fuera de combate.',
    saveResults: 'Con 15+ recuperas 1 PG. Un 20 natural te deja con 1 PG. Un fallo añade 1 nivel de sangrado, o 2 si fallas por 5 o más. Con un 1 natural también pierdes el conocimiento.',
    threshold: 'Umbral de muerte',
    bleeding: 'Sangrado',
    bleedDamage: 'Recibir daño al inicio del turno',
    bleedSpend: 'Curación para reducir el sangrado',
    patch: 'Por 1 PA haz una prueba de Supervivencia CD 10. Elimina 1 nivel si fallas, 2 si aciertas y 1 más por cada 5 por encima de 10.',
    kit: 'Kit de supervivencia',
    kitUse: 'Limitar la siguiente curación al umbral de herido',
    kitRule: 'Gasta 1 PA y uno de los 5 usos. Superar una prueba de Supervivencia CD 10 cura 1 PG y 1 más por cada 5 por encima de 10. Introduce la curación arriba y anota el uso manualmente.',
    healingPenalty: 'Penalización a la curación',
    exhaustion: 'Agotamiento',
    trueFormDamage: 'Dañar la forma natural',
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
    burrowSpeed: 'Velocidad de excavación',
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
  const [damageTarget, setDamageTarget] = createSignal();
  const [kit, setKit] = createSignal(false);
  const [bleedSpend, setBleedSpend] = createSignal('0');
  const bleeding = () => Number(props.character.conditions_v2?.bleeding || 0);
  const exhaustion = () => Number(props.character.conditions_v2?.exhaustion || 0);
  const healingPenalty = () => health().healing_penalty || 0;
  const dead = () => exhaustion() >= 6 || (health().current <= 0 && health().current <= health().death_threshold);
  const atDeathsDoor = () => health().current <= 0 && !dead();
  const bleedOptions = createMemo(() => Object.fromEntries(
    Array.from({ length: bleeding() + 1 }, (_, index) => [index, String(index)])
  ));
  const damageTrueForm = () => health().true_form_current != null && damageTarget() === props.character.wild_form;

  const rollableStat = (name, value, command) => ({
    name,
    value: signed(value),
    scenario: { provider: 'dc20', command, title: name, bonus: value, initialAdvantage: -props.character.equipment_penalty, maxAdvantage: 10 }
  });

  const speeds = createMemo(() => props.character.speeds || {});
  const additionalSpeeds = createMemo(() => Object.entries(speeds())
    .filter(([slug]) => slug !== 'ground')
    .map(([slug, value]) => `${{
      swim: i18n().swimSpeed,
      climb: i18n().climbSpeed,
      burrow: i18n().burrowSpeed,
      flight: i18n().flightSpeed,
      glide: i18n().glideSpeed
    }[slug] || slug} ${value}`)
    .join(' · '));

  const senses = createMemo(() => Object.entries(props.character.visions || {})
    .filter(([slug, range]) => i18n().visions[slug] && range > 0)
    .map(([slug, range]) => `${i18n().visions[slug]} ${range}`)
    .join(' · '));

  const keyStats = createMemo(() => [
    { name: i18n().combatMastery, value: props.character.combat_mastery },
    { name: i18n().precisionDefense, value: props.character.precision_defense?.default },
    { name: i18n().areaDefense, value: props.character.area_defense?.default },
    { name: i18n().saveDc, value: props.character.save_dc },
    { name: i18n().startingMovement, value: props.character.starting_movement },
    { name: i18n().tier, value: props.character.tier },
    { name: i18n().speed, value: speeds().ground, detail: additionalSpeeds() },
    { name: i18n().size, value: localize(config.sizes[props.character.size]?.name || {}, locale()) },
    { name: i18n().breath, value: props.character.breath },
    rollableStat(i18n().attack, props.character.attack, '/check attack self'),
    rollableStat(i18n().spellCheck, props.character.spell_check, '/check attack spell_check'),
    rollableStat(i18n().martialCheck, props.character.martial_check, '/check attack martial')
  ]);

  const healthStatus = createMemo(() => {
    const { current, bloodied, well_bloodied } = health();
    if (current == null) return;

    if (dead()) return i18n().dead;
    const total = Number(current);
    if (total > bloodied) return i18n().healthy;
    if (total > well_bloodied) return i18n().bloodied;
    if (total > 0) return i18n().wellBloodied;

    return i18n().deathsDoor;
  });

  const resources = () => [
    ['stamina_points', i18n().stamina, props.character.stamina_points, props.character.stamina_spend_limit],
    ['mana_points', i18n().mana, props.character.mana_points, props.character.mana_spend_limit],
    ['rest_points', i18n().rest, props.character.rest_points],
    ['grit_points', i18n().grit, props.character.grit_points]
  ].filter(([, , values]) => values && values.max > 0);

  const updateResource = async (slug, payload, onSaved) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, { [slug]: payload });
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSaved?.();
      }
    );
  };

  const damageHealth = (amount) => {
    if (damageTrueForm()) {
      setDamageTarget(undefined);
      return updateResource('true_form_damage', amount);
    }

    const temporary = Number(health().temp || 0);
    const absorbed = Math.min(temporary, amount);
    const deathThreshold = Number(health().death_threshold || 0);

    return updateResource('health', {
      ...health(),
      current: Math.max(props.character.wild_form ? -Infinity : deathThreshold, Number(health().current || 0) - (amount - absorbed)),
      temp: temporary - absorbed
    });
  };

  const healHealth = (amount) => updateResource('healing', {
    amount,
    bleeding: Math.min(bleeding(), Number(bleedSpend())),
    survival_kit: kit()
  }, () => {
    setKit(false);
    setBleedSpend('0');
  });

  const deathSave = () => props.onOpenRoll({
    provider: 'dc20',
    command: '/check save death',
    title: i18n().deathSave,
    bonus: props.character.death_save_bonus - exhaustion(),
    initialAdvantage: props.character.save_advantages?.death,
    maxAdvantage: 10
  });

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
      <Show when={senses()}><p class="dc20-detail">{senses()}</p></Show>
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        temporary={health().temp}
        status={healthStatus()}
        onDamage={damageHealth}
        healLabel={kit() ? i18n().kit : undefined}
        onHeal={props.character.wild_form || Number(health().current || 0) < Number(health().max || 0) ? healHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <Show when={health().true_form_current != null}>
        <Checkbox
          label={`${i18n().trueFormDamage} (${health().true_form_current})`}
          checked={damageTrueForm()}
          onChange={(checked) => setDamageTarget(checked ? props.character.wild_form : undefined)}
        />
      </Show>
      <Show when={exhaustion() || healingPenalty()}>
        <p class="dc20-detail">{[
          exhaustion() && `${i18n().exhaustion} ${exhaustion()}`,
          healingPenalty() && `${i18n().healingPenalty} −${healingPenalty()}`
        ].filter(Boolean).join(' · ')}</p>
      </Show>
      <Show when={atDeathsDoor()}>
        <div class="dc20-panel">
          <strong>{i18n().threshold} · {health().death_threshold}</strong>
          <p class="dc20-detail">{i18n().doorRule.replace('{ap}', health().death_ap_loss ?? 3)}</p>
          <Button size="small" variant="secondary" onClick={deathSave}>{i18n().deathSave}</Button>
          <p class="dc20-detail">{i18n().saveResults}</p>
        </div>
      </Show>
      <Show when={bleeding() > 0}>
        <div class="dc20-panel">
          <strong>{i18n().bleeding} {bleeding()}</strong>
          <Button size="small" variant="danger" onClick={() => damageHealth(bleeding())}>{i18n().bleedDamage} (−{bleeding()})</Button>
          <p class="dc20-detail">{i18n().patch}</p>
          <Select label={i18n().bleedSpend} options={bleedOptions()} value={bleedSpend()} onChange={setBleedSpend} />
        </div>
      </Show>
      <DisclosureCard title={i18n().kit}>
        <p class="dc20-detail">{i18n().kitRule}</p>
        <Checkbox label={`${i18n().kitUse} (${health().bloodied})`} checked={kit()} onChange={setKit} />
      </DisclosureCard>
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
