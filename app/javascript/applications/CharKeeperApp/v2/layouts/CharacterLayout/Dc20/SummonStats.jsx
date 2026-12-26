import { createMemo, For, Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    title: 'Stat block',
    precisionDefense: 'Precision defense',
    areaDefense: 'Area defense',
    prime: 'Prime modifier',
    saveDc: 'Save DC',
    speed: 'Speed',
    combatMastery: 'Combat mastery',
    burrowSpeed: 'Burrow speed',
    climbSpeed: 'Climb speed',
    flySpeed: 'Fly speed',
    swimSpeed: 'Swim speed',
    baseTraits: 'Base traits',
    extraTraits: 'Additional traits'
  },
  ru: {
    title: 'Характеристики',
    precisionDefense: 'Точечная защита',
    areaDefense: 'Площадная защита',
    prime: 'Основной модификатор',
    saveDc: 'СЛ спаса',
    speed: 'Скорость',
    combatMastery: 'Боевое мастерство',
    burrowSpeed: 'Скорость рытья',
    climbSpeed: 'Скорость лазания',
    flySpeed: 'Скорость полёта',
    swimSpeed: 'Скорость плавания',
    baseTraits: 'Базовые способности',
    extraTraits: 'Дополнительные способности'
  },
  es: {
    title: 'Bloque de estadísticas',
    precisionDefense: 'Defensa de precisión',
    areaDefense: 'Defensa de área',
    prime: 'Modificador principal',
    saveDc: 'CD de salvación',
    speed: 'Velocidad',
    combatMastery: 'Maestría de combate',
    burrowSpeed: 'Velocidad de excavación',
    climbSpeed: 'Velocidad de trepar',
    flySpeed: 'Velocidad de vuelo',
    swimSpeed: 'Velocidad de nado',
    baseTraits: 'Rasgos básicos',
    extraTraits: 'Rasgos adicionales'
  }
};

const movement = {
  burrow_speed: 'burrowSpeed',
  climb_speed: 'climbSpeed',
  fly_speed: 'flySpeed',
  swim_speed: 'swimSpeed'
};

export const SummonStats = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const stats = createMemo(() => {
    const values = props.instance.stats;
    const labels = i18n();

    const attributes = Object.entries(config.abilities).map(([key, attribute]) => ({
      label: localize(attribute.name, locale()),
      value: values[key],
      roll: key
    }));

    const speeds = Object.entries(movement)
      .filter(([key]) => values[key] !== undefined)
      .map(([key, label]) => ({ label: labels[label], value: values[key] }));

    return [
      { label: labels.prime, value: values.prime, roll: 'prime' },
      { label: labels.precisionDefense, value: values.precision_defense },
      { label: labels.areaDefense, value: values.area_defense },
      { label: labels.saveDc, value: values.save_dc },
      ...attributes,
      ...speeds,
      { label: labels.speed, value: values.speed },
      { label: labels.combatMastery, value: values.combat_mastery }
    ];
  });

  const openRoll = (stat) => props.onOpenRoll({
    provider: 'dc20',
    command: `/check attr ${stat.roll}`,
    title: `${props.name} · ${stat.label}`,
    bonus: props.instance.stats.check_bonuses[stat.roll],
    maxAdvantage: 10
  });

  return (
    <details class="dc20-option-group">
      <summary>{i18n().title}</summary>
      <dl class="dc20-summon-stats">
        <For each={stats()}>
          {(stat) =>
            <div>
              <dt>{stat.label}</dt>
              <dd>
                <Show when={stat.roll} fallback={stat.value}>
                  <button type="button" class="dc20-summon-roll" aria-label={`${stat.label} ${stat.value}`} onClick={() => openRoll(stat)}>
                    {stat.value >= 0 ? `+${stat.value}` : stat.value}
                  </button>
                </Show>
              </dd>
            </div>
          }
        </For>
      </dl>
      <div class="dc20-summon-base-traits">
        <h5>{i18n().baseTraits}</h5>
        <dl>
          <For each={props.instance.base_traits}>
            {(trait) =>
              <div>
                <dt>{localize(trait.title, locale())}</dt>
                <dd>{localize(trait.description, locale())}</dd>
              </div>
            }
          </For>
        </dl>
        <Show when={props.traits.length}>
          <h5>{i18n().extraTraits}</h5>
          <dl>
            <For each={props.traits}>
              {([slug, trait]) =>
                <div>
                  <dt>
                    {localize(trait.title, locale())}
                    <Show when={props.instance.ancestry_features[slug] > 1}> ×{props.instance.ancestry_features[slug]}</Show>
                  </dt>
                  <dd>{localize(trait.description, locale())}</dd>
                </div>
              }
            </For>
          </dl>
        </Show>
      </div>
    </details>
  );
};
