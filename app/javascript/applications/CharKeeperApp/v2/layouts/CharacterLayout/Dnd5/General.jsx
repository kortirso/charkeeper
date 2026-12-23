import { createMemo, Show } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterSkills, Conditions } from '../../../components';
import { localize } from '../../../helpers';
import { DndWildShapes } from '../../../layouts';
import { dndClassNames, dndDescription, useDndLocale } from './locale';
import config from '../../../data/dnd2024.json';

const TRANSLATION = {
  en: {
    abilities: 'Abilities',
    save: 'Save'
  },
  ru: {
    abilities: 'Характеристики',
    save: 'Спас'
  },
  es: {
    abilities: 'Características',
    save: 'Salv'
  }
};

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

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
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
