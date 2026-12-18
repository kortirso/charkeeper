import { createMemo, For } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CharacterSkills, Conditions } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    keyPoints: 'Key attribute points',
    secondaryPoints: 'Secondary attribute points',
    armor: 'Defense',
    size: 'Size',
    armorAndShield: 'Defense / shield',
    initiative: 'Initiative',
    speed: 'Speed'
  },
  ru: {
    abilities: 'Характеристики',
    keyPoints: 'Очки основных характеристик',
    secondaryPoints: 'Очки второстепенных характеристик',
    armor: 'Защита',
    size: 'Размер',
    armorAndShield: 'Защита / щит',
    initiative: 'Инициатива',
    speed: 'Скорость'
  },
  es: {
    abilities: 'Características',
    keyPoints: 'Puntos de características clave',
    secondaryPoints: 'Puntos de características secundarias',
    armor: 'Defensa',
    size: 'Tamaño',
    armorAndShield: 'Defensa / escudo',
    initiative: 'Iniciativa',
    speed: 'Velocidad'
  }
};

const signed = (value) => value === undefined || value === null ? '—' : Number(value) >= 0 ? `+${value}` : value;

export const NimbleGeneral = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const additional = createMemo(() => {
    const mainClass = config.classes[props.character.main_class];
    const subclass = props.character.subclass;
    return [
      localize(mainClass?.name || {}, locale()),
      subclass && (localize(mainClass?.subclasses?.[subclass]?.name || {}, locale()) || subclass)
    ].filter(Boolean).join(' · ');
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

  const attributeAdvancements = createMemo(() => {
    const keys = props.character.keys || [];
    return [
      { points: props.character.key_points, label: i18n().keyPoints, items: items().filter((item) => keys.includes(item.slug)) },
      { points: props.character.secondary_points, label: i18n().secondaryPoints, items: items().filter((item) => !keys.includes(item.slug)) }
    ].filter((entry) => entry.points > 0 && entry.items.length > 0);
  });

  const keyStats = createMemo(() => [
    {
      name: props.character.separate_shield ? i18n().armorAndShield : i18n().armor,
      value: props.character.separate_shield
        ? `${props.character.armor ?? 0} / ${props.character.shield ?? 0}`
        : Number(props.character.armor || 0) + Number(props.character.shield || 0)
    },
    {
      name: i18n().initiative,
      value: signed(props.character.initiative),
      scenario: {
        provider: 'nimble',
        command: '/check initiative self',
        title: i18n().initiative,
        bonus: props.character.initiative,
        maxAdvantage: 10
      }
    },
    { name: i18n().speed, value: props.character.speed },
    { name: i18n().size, value: localize(config.sizes[props.character.size]?.name || {}, locale()) || props.character.size }
  ]);

  return (
    <CharacterIdentity {...props} description={props.character.names?.ancestry_name} additional={additional()}>
      <CharacterKeyStats items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        hint={attributeAdvancements().length > 0 && (
          <For each={attributeAdvancements()}>
            {(entry) =>
              <span class="nimble-attribute-hint">
                {entry.label} +{entry.points} · {entry.items.map((item) => item.name).join(' / ')}
              </span>
            }
          </For>
        )}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modified_abilities || {}}
        field="abilities"
        gridClass="character-stat-grid-four"
        canDecrease={(value) => value > -1}
        canIncrease={(value) => value < 7}
        scenarioFor={(slug) => ({
          provider: 'nimble',
          command: `/check save ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: props.character.modified_abilities?.[slug],
          maxAdvantage: 10,
          initialAdvantage: props.character.saves?.[0] === slug ? 1 : props.character.saves?.[1] === slug ? -1 : 0
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} field="conditions" onReloadCharacter={props.onReloadCharacter} />
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
