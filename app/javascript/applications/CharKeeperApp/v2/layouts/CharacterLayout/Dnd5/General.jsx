import { createMemo, Show } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CharacterSkills, Conditions } from '../../../components';
import { localize } from '../../../helpers';
import { DndWildShapes } from '../../../layouts';
import { dndClassNames, dndDescription, useDndLocale } from './locale';
import config from '../../../data/dnd2024.json';

const TRANSLATION = {
  en: {
    abilities: 'Abilities',
    armorClass: 'Armor class',
    burrowSpeed: 'Burrow speed',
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
    burrowSpeed: 'Скорость рытья',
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
    burrowSpeed: 'Velocidad de excavación',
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

export const DndGeneral = (props) => {
  const currentLocale = useDndLocale();
  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const character = () => props.character;
  const description = createMemo(() => dndDescription(character(), currentLocale()));
  const additional = createMemo(() => {
    const alignment = config.alignments[character().alignment]?.name;
    return [...dndClassNames(character(), currentLocale()), alignment && localize(alignment, currentLocale())]
      .filter(Boolean).join(' · ');
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, currentLocale())
  })));

  const additionalSpeeds = createMemo(() => Object.entries(props.character.speeds || {})
    .map(([slug, value]) => `${{
      burrow: i18n().burrowSpeed,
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
        provider: character().provider,
        command: '/check initiative empty',
        title: i18n().initiative,
        bonus: props.character.initiative
      }
    },
    { name: i18n().speed, value: props.character.speed, detail: additionalSpeeds() }
  ]);

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
      <div class="dnd-key-stats">
        <CharacterKeyStats items={keyStats()} onOpenRoll={props.onOpenRoll} />
      </div>
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        hint={props.abilityHint}
        editorNotice={props.editorNotice}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modifiers || {}}
        scoreValues={character().modified_abilities || character().abilities}
        saveValues={props.character.save_dc || {}}
        saveLabel={i18n().save}
        field="abilities"
        scenarioFor={(slug) => ({
          provider: character().provider,
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, currentLocale()),
          bonus: props.character.modifiers?.[slug]
        })}
        saveScenarioFor={(slug) => ({
          provider: character().provider,
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(config.abilities[slug].name, currentLocale())}`,
          bonus: props.character.save_dc?.[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <Show when={character().provider === 'dnd2024' && character().classes.druid}>
        <DndWildShapes character={character()} onReplaceCharacter={props.onReplaceCharacter} />
      </Show>
      <CharacterSkills
        character={character()}
        config={config}
        dataLocale={currentLocale()}
        hint={props.skillHint}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
    </CharacterIdentity>
  );
};
