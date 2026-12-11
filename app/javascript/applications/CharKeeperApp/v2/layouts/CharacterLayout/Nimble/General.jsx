import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CharacterSkills, Conditions } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    armor: 'Armor',
    armorAndShield: 'Armor / shield',
    initiative: 'Initiative',
    speed: 'Speed'
  },
  ru: {
    abilities: 'Характеристики',
    armor: 'Броня',
    armorAndShield: 'Броня / щит',
    initiative: 'Инициатива',
    speed: 'Скорость'
  },
  es: {
    abilities: 'Características',
    armor: 'Armadura',
    armorAndShield: 'Armadura / escudo',
    initiative: 'Iniciativa',
    speed: 'Velocidad'
  }
};

const signed = (value) => value === undefined || value === null ? '—' : Number(value) >= 0 ? `+${value}` : value;

export const NimbleGeneral = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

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
    { name: i18n().speed, value: props.character.speed }
  ]);

  return (
    <CharacterIdentity {...props} description={props.character.names?.ancestry_name} additional={additional()}>
      <CharacterKeyStats items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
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
