import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterSkills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dnd5.json';
import abilitiesConfig from '../../../data/dnd2024.json';

const TRANSLATION = {
  en: {
    abilities: 'Abilities',
    save: 'Save'
  },
  ru: {
    abilities: 'Характеристики',
    save: 'Спасбросок'
  },
  es: {
    abilities: 'Características',
    save: 'Salvación'
  }
};

export const Dnd5General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const description = createMemo(() => {
    const race = config.races[props.character.race];
    const name = race?.subraces?.[props.character.subrace]?.name || race?.name;
    return name ? localize(name, locale()) : undefined;
  });

  const additional = createMemo(() => Object.keys(props.character.classes || {})
    .map((item) => config.classes[item]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));

  const items = createMemo(() => Object.entries(abilitiesConfig.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, locale())
  })));

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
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
          provider: 'dnd5',
          command: `/check attr ${slug}`,
          title: localize(abilitiesConfig.abilities[slug].name, locale()),
          bonus: props.character.modifiers?.[slug]
        })}
        saveScenarioFor={(slug) => ({
          provider: 'dnd5',
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(abilitiesConfig.abilities[slug].name, locale())}`,
          bonus: props.character.save_dc?.[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <CharacterSkills character={props.character} config={abilitiesConfig} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
