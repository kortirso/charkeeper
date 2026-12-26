import { createMemo, createSignal, For, onMount, Show, batch } from 'solid-js';
import { Dynamic } from 'solid-js/web';

import { DiceIcon, Edit } from '../../../assets';
import { SectionHeading, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, readFromCache, writeToCache, signed } from '../../../helpers';

import { fetchTagInfoRequest } from './api';

const DISTANCE_SETTINGS_CACHE_NAME = 'DistanceSettings';

const TRANSLATION = {
  en: {
    additional: 'Reserve',
    attacks: 'attacks',
    closeTag: 'Close tag description',
    heavyHit: 'Heavy',
    brutalHit: 'Brutal',
    criticalHit: 'Critical',
    damage: 'Damage',
    empty: 'No attacks are available for this character.',
    feet: 'ft',
    imperial: 'Feet',
    meters: 'm',
    metric: 'Meters',
    narrative: 'Narrative',
    primary: 'Ready to use',
    range: 'Range',
    roll: 'Roll attack and damage',
    settings: 'Distance units',
    showSquares: 'Squares',
    showSpaces: 'Spaces',
    spaces: 'sp.',
    squares: 'sq',
    thrownRoll: 'Roll thrown attack and damage'
  },
  ru: {
    additional: 'Запасное',
    attacks: 'атак',
    closeTag: 'Закрыть описание тега',
    heavyHit: 'Тяжёлое',
    brutalHit: 'Жестокое',
    criticalHit: 'Критическое',
    damage: 'Урон',
    empty: 'Для этого персонажа пока нет доступных атак.',
    feet: 'фт',
    imperial: 'Футы',
    meters: 'м',
    metric: 'Метры',
    narrative: 'Нарративная',
    primary: 'Подготовленное',
    range: 'Дистанция',
    roll: 'Бросить атаку и урон',
    settings: 'Единицы дистанции',
    showSquares: 'Квадраты',
    showSpaces: 'Клетки',
    spaces: 'кл.',
    squares: 'кв',
    thrownRoll: 'Бросить метательную атаку и урон'
  },
  es: {
    additional: 'Reserva',
    attacks: 'ataques',
    closeTag: 'Cerrar descripción de etiqueta',
    heavyHit: 'Fuerte',
    brutalHit: 'Golpe brutal',
    criticalHit: 'Crítico',
    damage: 'Daño',
    empty: 'Este personaje no tiene ataques disponibles.',
    feet: 'ft',
    imperial: 'Pies',
    meters: 'm',
    metric: 'Metros',
    narrative: 'Narrativa',
    primary: 'Listo para usar',
    range: 'Alcance',
    roll: 'Tirar ataque y daño',
    settings: 'Unidades de distancia',
    showSquares: 'Casillas',
    showSpaces: 'Espacios',
    spaces: 'esp.',
    squares: 'cas',
    thrownRoll: 'Tirar ataque arrojadizo y daño'
  }
};

const DAGGERHEART_RANGES = {
  melee: { en: 'Melee', ru: 'Вплотную', es: 'Cuerpo a cuerpo' },
  'very close': { en: 'Very close', ru: 'Очень близко', es: 'Muy cerca' },
  close: { en: 'Close', ru: 'Близко', es: 'Cerca' },
  far: { en: 'Far', ru: 'Далеко', es: 'Lejos' },
  'very far': { en: 'Very far', ru: 'Очень далеко', es: 'Muy lejos' }
};

const DAGGERHEART_SQUARES = {
  melee: 1,
  'very close': 3,
  close: 6,
  far: 12,
  'very far': 24
};

const FALLOUT_RANGES = {
  close: { en: 'Close', ru: 'Близкая', es: 'Cerca' },
  medium: { en: 'Medium', ru: 'Средняя', es: 'Media' },
  long: { en: 'Long', ru: 'Дальняя', es: 'Larga' }
};

const isDiceBonus = (value) => /^\d*d\d+$/i.test(value ?? '');

export const Combat = (props) => {
  const [tagInfo, setTagInfo] = createSignal();
  const [distanceSettings, setDistanceSettings] = createSignal({});
  const [showDistanceSettings, setShowDistanceSettings] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const mapping = createMemo(() => props.mapping ? localize(props.mapping, locale()) : {});

  const attacks = createMemo(() => props.character.attacks || []);
  const primaryAttacks = createMemo(() => attacks().filter((attack) => attack.ready_to_use !== false));
  const reserveAttacks = createMemo(() => attacks().filter((attack) => attack.ready_to_use === false));
  const provider = () => props.provider || props.character.provider;
  const distanceMode = () => distanceSettings()[provider()] || (provider() === 'daggerheart' ? 'narrative' : 'showSquares');

  const distanceOptions = createMemo(() => ({
    ...(provider() === 'daggerheart' ? { narrative: i18n().narrative } : {}),
    showSquares: provider() === 'dc20' ? i18n().showSpaces : i18n().showSquares,
    imperial: i18n().imperial,
    metric: i18n().metric
  }));

  const supportsDistanceSettings = createMemo(() => {
    return !['cthulhu7', 'fallout'].includes(provider()) && attacks().some((attack) => {
      const value = attack.distance ?? attack.range;
      return value !== undefined && value !== null && value !== '';
    });
  });

  onMount(async () => {
    const cachedValue = await readFromCache(DISTANCE_SETTINGS_CACHE_NAME);
    if (!cachedValue) return;

    try {
      setDistanceSettings(JSON.parse(cachedValue));
    } catch { writeToCache(DISTANCE_SETTINGS_CACHE_NAME, null); }
  });

  const updateDistanceMode = (value) => {
    const nextSettings = { ...distanceSettings(), [provider()]: value };
    batch(() => {
      setDistanceSettings(nextSettings);
      setShowDistanceSettings(false);
    });
    writeToCache(DISTANCE_SETTINGS_CACHE_NAME, JSON.stringify(nextSettings));
  };

  const range = (attack) => {
    const value = attack.distance ?? attack.range;
    if (value === undefined || value === null || value === '') return null;
    if (provider() === 'daggerheart' && distanceMode() === 'narrative') {
      return DAGGERHEART_RANGES[value] ? localize(DAGGERHEART_RANGES[value], locale()) : value;
    }
    if (provider() === 'fallout') {
      return FALLOUT_RANGES[value] ? localize(FALLOUT_RANGES[value], locale()) : value;
    }
    if (provider() === 'cthulhu7') return value;

    let distances;
    if (provider() === 'daggerheart') distances = [DAGGERHEART_SQUARES[value] * 5];
    else if (['dnd5', 'dnd2024', 'cosmere', 'pathfinder2'].includes(provider())) {
      distances = String(value).split('/').map((item) => Number.parseInt(item, 10));
    } else if (provider() === 'dc20') {
      distances = String(value).split('/').map((item) => Number.parseInt(item, 10) * 5);
    } else if (provider() === 'nimble') distances = [Number(value) * 5];
    else if (props.config?.rangeUnit === 'squares') distances = [Number(value) * 5];
    else if (props.config?.rangeUnit === 'feet') distances = [Number(value)];
    else return value;

    const converted = distances.map((distance) => {
      if (distanceMode() === 'imperial') return distance;
      if (distanceMode() === 'metric') return Number((distance * 0.3).toFixed(2));
      return distance / 5;
    }).join('/');

    if (distanceMode() === 'imperial') return `${converted} ${i18n().feet}`;
    if (distanceMode() === 'metric') return `${converted} ${i18n().meters}`;
    return `${converted} ${provider() === 'dc20' ? i18n().spaces : i18n().squares}`;
  };

  const damage = (attack) => {
    const base = attack.damage ?? '—';
    if (isDiceBonus(attack.damage_bonus)) return `${base}+${attack.damage_bonus}`;

    const bonus = Number(attack.damage_bonus || 0);
    return Number.isFinite(bonus) && bonus !== 0 ? `${base}${signed(bonus)}` : base;
  };

  const damageScenario = (attack) => {
    const hasDiceBonus = isDiceBonus(attack.damage_bonus);
    const formula = hasDiceBonus ? damage(attack) : attack.damage;
    if (!String(formula ?? '').toLowerCase().includes('d')) return undefined;

    return {
      formula,
      bonus: hasDiceBonus ? 0 : Number(attack.damage_bonus || 0),
      deadly: attack.tooltips?.deadly,
      fatal: attack.tooltips?.fatal
    };
  };

  const scenario = (attack, attackBonus = attack.attack_bonus) => {
    const system = provider();
    const base = {
      kind: 'attack',
      provider: system,
      title: attack.name,
      command: `/check attack "${attack.name}"`,
      bonus: Number(attackBonus || 0),
      initialAdvantage: attack.advantage,
      maxAdvantage: props.config?.maxAdvantage || 1,
      damage: damageScenario(attack)
    };

    if (system === 'dc20') return { ...base, tags: attack.tags, dualWield: attack.dual_wield };

    if (system === 'cthulhu7') {
      return {
        ...base,
        command: `/check skill "${attack.slug}"`,
        dc: attack.attack_bonus,
        allowTargetInput: false
      };
    }

    if (system === 'fallout') {
      const skill = props.character.skills?.find((item) => item.slug === attack.kind);
      return {
        ...base,
        command: `/check skill "${attack.name}"`,
        target: Number(skill?.modifier || 0) + Number(skill?.attribute_modifier || 0),
        expertise: skill?.expertise ? Number(skill.modifier || 0) : 1,
        damage: {
          diceCount: Number(attack.damage || 0),
          command: `/check damage "${attack.name}" --target ${Number(attack.damage || 0)}${attack.id ? ` --id "${attack.id}"` : ''}`
        }
      };
    }

    if (system === 'nimble') {
      return {
        ...base,
        dice: attack.attack || attack.damage,
        bonus: Number(attack.damage_bonus || 0),
        secondaryDamage: attack.attack ? attack.damage : null,
        critable: attack.critable,
        vicious: Object.keys(attack.tags || {}).includes('vicious'),
        damage: undefined
      };
    }

    return base;
  };

  const openAttack = (attack, attackBonus) => props.onOpenRoll(scenario(attack, attackBonus));

  const showTagInfo = async (attack, tag, title) => {
    const system = ['dnd5', 'dnd2024'].includes(provider()) ? 'dnd' : provider();
    const result = await fetchTagInfoRequest(appState.accessToken, system, tag);

    setTagInfo({ attack, tag, title, description: result.value });
  };

  const AttackGroup = (groupProps) => (
    <Show when={groupProps.attacks.length > 0}>
      <section class="combat-group">
        <SectionHeading title={groupProps.title} />
        <div class="combat-list">
          <For each={groupProps.attacks}>
            {(attack) =>
              <article class="combat-attack">
                <div class="combat-attack-heading">
                  <div class="combat-attack-title">
                    <strong>{attack.name}</strong>
                    <Show when={range(attack)}><small>{i18n().range}: {range(attack)}</small></Show>
                  </div>
                  <div class="combat-attack-actions">
                    <button
                      type="button"
                      class="combat-roll"
                      aria-label={`${i18n().roll}: ${attack.name}`}
                      title={i18n().roll}
                      onClick={() => openAttack(attack)}
                    >
                      <DiceIcon type="D20" size={22} />
                      <Show when={attack.attack_bonus !== undefined}><span>{signed(attack.attack_bonus)}</span></Show>
                    </button>
                    <Show when={attack.thrown_attack_bonus !== undefined && attack.thrown_attack_bonus !== null}>
                      <button
                        type="button"
                        class="combat-roll"
                        aria-label={`${i18n().thrownRoll}: ${attack.name}`}
                        title={i18n().thrownRoll}
                        onClick={() => openAttack(attack, attack.thrown_attack_bonus)}
                      >
                        <DiceIcon type="D20" size={22} />
                        <span>{signed(attack.thrown_attack_bonus)}</span>
                      </button>
                    </Show>
                  </div>
                </div>
                <Show when={props.attackNotice?.(attack)}>
                  {(notice) => <p class="combat-notice">{notice()}</p>}
                </Show>
                <div class="combat-attack-stats">
                  <span><small>{i18n().damage}</small><strong>{damage(attack)}</strong></span>
                  <Show when={provider() === 'dc20'}>
                    <span><small>{i18n().heavyHit}</small><strong>{attack.heavy_damage}</strong></span>
                    <span><small>{i18n().brutalHit}</small><strong>{attack.brutal_damage}</strong></span>
                    <span><small>{i18n().criticalHit}</small><strong>{signed(attack.critical_bonus)}</strong></span>
                    <Show when={attack.critical_on_brutal}>
                      <span><small>{i18n().brutalHit} + {i18n().criticalHit}</small><strong>{attack.brutal_damage + attack.critical_on_brutal}</strong></span>
                    </Show>
                  </Show>
                  <Show when={attack.attacks}>
                    <span><small>{i18n().attacks}</small><strong>{attack.attacks}</strong></span>
                  </Show>
                </div>
                <Show when={Object.keys(attack.tags || {}).length > 0 || Object.keys(attack.modifiers || {}).length > 0}>
                  <div class="combat-tags">
                    <For each={Object.entries(attack.tags)}>
                      {([tag, title]) =>
                        <button
                          type="button"
                          aria-expanded={tagInfo()?.attack === attack && tagInfo()?.tag === tag}
                          onClick={() => showTagInfo(attack, tag, title)}
                        >
                          {title}
                        </button>
                      }
                    </For>
                    <For each={Object.entries(attack.modifiers || {})}>
                      {([slug, value]) =>
                        <span class="combat-modifier">{mapping()[slug] || slug} {signed(value)}</span>
                      }
                    </For>
                    <Show when={tagInfo()?.attack === attack}>
                      <div class="combat-tag-popover" role="tooltip">
                        <div>
                          <strong>{tagInfo().title}</strong>
                          <button type="button" aria-label={i18n().closeTag} onClick={() => setTagInfo()}>×</button>
                        </div>
                        <p>{tagInfo().description}</p>
                      </div>
                    </Show>
                  </div>
                </Show>
                <Show when={(attack.features || []).length > 0}>
                  <For each={attack.features}>
                    {(feature) =>
                      <p class="combat-description" innerHTML={feature} /> // eslint-disable-line solid/no-innerhtml
                    }
                  </For>
                </Show>
                <Show when={(attack.features_text || []).length > 0}>
                  <For each={attack.features_text}>
                    {(feature) =>
                      <p class="combat-description" innerHTML={feature} /> // eslint-disable-line solid/no-innerhtml
                    }
                  </For>
                </Show>
                <Show when={Array.isArray(attack.notes) ? attack.notes.length > 0 : Boolean(attack.notes)}>
                  <p class="combat-description">{Array.isArray(attack.notes) ? attack.notes.join('\n') : attack.notes}</p>
                </Show>
              </article>
            }
          </For>
        </div>
      </section>
    </Show>
  );

  return (
    <section class="combat">
      <Show when={props.summary}>
        <Dynamic
          component={props.summary}
          character={props.character}
          onOpenRoll={props.onOpenRoll}
          onReloadCharacter={props.onReloadCharacter}
          onReplaceCharacter={props.onReplaceCharacter}
        />
      </Show>
      <Show when={attacks().length > 0} fallback={<div class="empty-state">{i18n().empty}</div>}>
        <Show when={supportsDistanceSettings()}>
          <div class="combat-distance-controls">
            <button
              type="button"
              class="combat-distance-toggle"
              aria-expanded={showDistanceSettings()}
              aria-label={i18n().settings}
              title={`${i18n().settings}: ${distanceOptions()[distanceMode()]}`}
              onClick={() => setShowDistanceSettings(!showDistanceSettings())}
            >
              <Edit size={18} />
              <span>{distanceOptions()[distanceMode()]}</span>
            </button>
            <Show when={showDistanceSettings()}>
              <Select
                containerClass="combat-distance-settings"
                label={i18n().settings}
                options={distanceOptions()}
                value={distanceMode()}
                onChange={updateDistanceMode}
              />
            </Show>
          </div>
        </Show>
        <Show
          when={props.attackGroupTitle}
          fallback={<>
            <AttackGroup title={i18n().primary} attacks={primaryAttacks()} />
            <AttackGroup title={i18n().additional} attacks={reserveAttacks()} />
          </>}
        >
          <AttackGroup title={props.attackGroupTitle} attacks={attacks()} />
        </Show>
      </Show>
    </section>
  );
};
