import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, Conditions, Dc20Skills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    attributePoints: 'Attribute points left',
    mentalSave: 'Mental save',
    physicalSave: 'Physical save',
    prime: 'Prime',
    save: 'Save'
  },
  ru: {
    abilities: 'Характеристики',
    attributePoints: 'Осталось очков характеристик',
    mentalSave: 'Ментальный спас',
    physicalSave: 'Физический спас',
    prime: 'Основная',
    save: 'Спас'
  },
  es: {
    abilities: 'Características',
    attributePoints: 'Puntos de atributo restantes',
    mentalSave: 'Salvación mental',
    physicalSave: 'Salvación física',
    prime: 'Principal',
    save: 'Salvación'
  }
};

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

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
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
