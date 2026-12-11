import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CharacterSkills, Conditions } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/cosmere.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    attributePoints: 'Attribute points left',
    cognitiveDefense: 'Cognitive defense',
    deflect: 'Deflect',
    movement: 'Movement',
    physicalDefense: 'Physical defense',
    senses: 'Senses',
    spiritualDefense: 'Spiritual defense'
  },
  ru: {
    abilities: 'Характеристики',
    attributePoints: 'Осталось очков характеристик',
    cognitiveDefense: 'Когнитивная защита',
    deflect: 'Отражение',
    movement: 'Скорость',
    physicalDefense: 'Физическая защита',
    senses: 'Чувства',
    spiritualDefense: 'Духовная защита'
  },
  es: {
    abilities: 'Características',
    attributePoints: 'Puntos de atributo restantes',
    cognitiveDefense: 'Defensa cognitiva',
    deflect: 'Desvío',
    movement: 'Movimiento',
    physicalDefense: 'Defensa física',
    senses: 'Sentidos',
    spiritualDefense: 'Defensa espiritual'
  }
};

export const CosmereGeneral = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, locale())
  })));

  const pointsLeft = (draft) => {
    const initial = Object.values(props.character.abilities || {}).reduce((sum, value) => sum + value, 0);
    const current = Object.values(draft).reduce((sum, value) => sum + value, 0);
    return props.character.attribute_points - (current - initial);
  };

  const keyStats = createMemo(() => [
    { name: i18n().physicalDefense, value: props.character.defense?.physical },
    { name: i18n().cognitiveDefense, value: props.character.defense?.cognitive },
    { name: i18n().spiritualDefense, value: props.character.defense?.spiritual },
    { name: i18n().deflect, value: props.character.deflect },
    { name: i18n().movement, value: props.character.movement },
    { name: i18n().senses, value: props.character.senses_range }
  ]);

  return (
    <CharacterIdentity
      {...props}
      description={props.character.names?.ancestry_name}
      additional={props.character.names?.setting_name}
    >
      <CharacterKeyStats items={keyStats()} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modified_abilities || {}}
        field="abilities"
        editorNotice={(draft) => `${i18n().attributePoints}: ${pointsLeft(draft)}`}
        canDecrease={(value) => value > 0}
        canIncrease={(value, slug, draft) => {
          const belowMaximum = props.character.level !== 1 || value < props.character.max_abilities?.[slug];
          return belowMaximum && pointsLeft(draft) > 0;
        }}
        buildPayload={(draft) => ({ abilities: draft, attribute_points: pointsLeft(draft) })}
        scenarioFor={(slug) => ({
          provider: 'cosmere',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: props.character.modified_abilities?.[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
