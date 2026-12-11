import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, Conditions, Dc20Skills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    areaDefense: 'Area defense',
    attack: 'Attack',
    attributePoints: 'Attribute points left',
    climbSpeed: 'Climb speed',
    combatMastery: 'Combat mastery',
    flightSpeed: 'Flight speed',
    glideSpeed: 'Glide speed',
    initiative: 'Initiative',
    martialCheck: 'Martial',
    mentalSave: 'Mental save',
    physicalSave: 'Physical save',
    precisionDefense: 'Precision defense',
    prime: 'Prime',
    save: 'Save',
    saveDc: 'Save DC',
    speed: 'Speed',
    spellCheck: 'Spell',
    swimSpeed: 'Swim speed'
  },
  ru: {
    abilities: 'Характеристики',
    areaDefense: 'Защита по области',
    attack: 'Атака',
    attributePoints: 'Осталось очков характеристик',
    climbSpeed: 'Скорость лазания',
    combatMastery: 'Боевое мастерство',
    flightSpeed: 'Скорость полёта',
    glideSpeed: 'Скорость планирования',
    initiative: 'Инициатива',
    martialCheck: 'Приёмы',
    mentalSave: 'Ментальный спасбросок',
    physicalSave: 'Физический спасбросок',
    precisionDefense: 'Точечная защита',
    prime: 'Основная',
    save: 'Спасбросок',
    saveDc: 'Сложность спасброска',
    speed: 'Скорость',
    spellCheck: 'Заклинания',
    swimSpeed: 'Скорость плавания'
  },
  es: {
    abilities: 'Características',
    areaDefense: 'Defensa de área',
    attack: 'Ataque',
    attributePoints: 'Puntos de atributo restantes',
    climbSpeed: 'Velocidad de trepar',
    combatMastery: 'Maestría de combate',
    flightSpeed: 'Velocidad de vuelo',
    glideSpeed: 'Velocidad de planeo',
    initiative: 'Iniciativa',
    martialCheck: 'Marcial',
    mentalSave: 'Salvación mental',
    physicalSave: 'Salvación física',
    precisionDefense: 'Defensa de precisión',
    prime: 'Principal',
    save: 'Salvación',
    saveDc: 'CD de salvación',
    speed: 'Velocidad',
    spellCheck: 'Conjuro',
    swimSpeed: 'Velocidad de nado'
  }
};

const signed = (value) => value === undefined || value === null ? '—' : Number(value) >= 0 ? `+${value}` : value;

export const Dc20General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const description = createMemo(() => props.character.ancestries
    ?.map((ancestry) => config.ancestries[ancestry]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));

  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

  const pointsLeft = (draft) => {
    const initial = Object.values(props.character.abilities || {}).reduce((sum, value) => sum + value, 0);
    const current = Object.values(draft).reduce((sum, value) => sum + value, 0);
    return `${i18n().attributePoints}: ${props.character.attribute_points - (current - initial)}`;
  };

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
    rollableStat(i18n().initiative, props.character.initiative, '/check initiative self'),
    { name: i18n().speed, value: speeds().ground, detail: additionalSpeeds() },
    rollableStat(i18n().attack, props.character.attack, '/check attack self'),
    rollableStat(i18n().spellCheck, props.character.spell_check, '/check attack self'),
    rollableStat(i18n().martialCheck, props.character.martial_check, '/check attack self')
  ]);

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
      <CharacterKeyStats items={keyStats()} onOpenRoll={props.onOpenRoll} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modified_abilities || {}}
        saveValues={props.character.attribute_saves || {}}
        saveLabel={i18n().save}
        field="abilities"
        gridClass="character-stat-grid-four"
        editorNotice={pointsLeft}
        canDecrease={(value) => value > -2}
        canIncrease={(value) => value < Math.floor(props.character.level / 5) + 3}
        scenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: props.character.modified_abilities?.[slug],
          maxAdvantage: 10
        })}
        saveScenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(config.abilities[slug].name, locale())}`,
          bonus: props.character.attribute_saves?.[slug],
          maxAdvantage: 10
        })}
        derivedItems={[
          {
            name: i18n().prime,
            value: props.character.modified_abilities?.prime,
            scenario: {
              provider: 'dc20',
              command: '/check attr prime',
              title: i18n().prime,
              bonus: props.character.modified_abilities?.prime,
              maxAdvantage: 10
            }
          },
          {
            name: i18n().physicalSave,
            value: props.character.physical_save,
            scenario: {
              provider: 'dc20',
              command: '/check attr physical_save',
              title: i18n().physicalSave,
              bonus: props.character.physical_save,
              maxAdvantage: 10
            }
          },
          {
            name: i18n().mentalSave,
            value: props.character.mental_save,
            scenario: {
              provider: 'dc20',
              command: '/check attr mental_save',
              title: i18n().mentalSave,
              bonus: props.character.mental_save,
              maxAdvantage: 10
            }
          }
        ]}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <Dc20Skills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
