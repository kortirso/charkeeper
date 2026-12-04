import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterSkills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes'
  },
  ru: {
    abilities: 'Характеристики'
  },
  es: {
    abilities: 'Características'
  }
};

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

  return (
    <CharacterIdentity {...props} description={props.character.names?.ancestry_name} additional={additional()}>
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
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
