import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CharacterSkills, Conditions } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dnd2024.json';

const TRANSLATION = {
  en: {
    abilities: 'Abilities',
    armorClass: 'Armor class',
    climbSpeed: 'Climb speed',
    flightSpeed: 'Flight speed',
    initiative: 'Initiative',
    proficiency: 'Proficiency bonus',
    speed: 'Speed',
    swimSpeed: 'Swim speed',
    save: 'Save'
  },
  ru: {
    abilities: 'Характеристики',
    armorClass: 'Класс брони',
    climbSpeed: 'Скорость лазания',
    flightSpeed: 'Скорость полёта',
    initiative: 'Инициатива',
    proficiency: 'Бонус мастерства',
    speed: 'Скорость',
    swimSpeed: 'Скорость плавания',
    save: 'Спас'
  },
  es: {
    abilities: 'Características',
    armorClass: 'Clase de armadura',
    climbSpeed: 'Velocidad de trepar',
    flightSpeed: 'Velocidad de vuelo',
    initiative: 'Iniciativa',
    proficiency: 'Bonificador de competencia',
    speed: 'Velocidad',
    swimSpeed: 'Velocidad de nado',
    save: 'Salv'
  }
};

const signed = (value) => value === undefined || value === null ? '—' : Number(value) >= 0 ? `+${value}` : value;

export const Dnd2024General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const description = () => props.character.legacy ? props.character.names?.legacy_name : props.character.names?.species_name;
  const additional = () => props.character.names?.class_names?.join(' · ');

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, locale())
  })));

  const additionalSpeeds = createMemo(() => Object.entries(props.character.speeds || {})
    .map(([slug, value]) => `${{
      swim: i18n().swimSpeed,
      flight: i18n().flightSpeed,
      climb: i18n().climbSpeed
    }[slug] || slug} ${value}`)
    .join(' · '));

  const keyStats = createMemo(() => [
    { name: i18n().proficiency, value: signed(props.character.proficiency_bonus) },
    { name: i18n().armorClass, value: props.character.armor_class },
    {
      name: i18n().initiative,
      value: signed(props.character.initiative),
      scenario: {
        provider: 'dnd2024',
        command: '/check initiative empty',
        title: i18n().initiative,
        bonus: props.character.initiative
      }
    },
    { name: i18n().speed, value: props.character.speed, detail: additionalSpeeds() }
  ]);

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
      <CharacterKeyStats items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modifiers || {}}
        scoreValues={props.character.abilities || {}}
        saveValues={props.character.save_dc || {}}
        saveLabel={i18n().save}
        field="abilities"
        scenarioFor={(slug) => ({
          provider: 'dnd2024',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: props.character.modifiers?.[slug]
        })}
        saveScenarioFor={(slug) => ({
          provider: 'dnd2024',
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(config.abilities[slug].name, locale())}`,
          bonus: props.character.save_dc?.[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
