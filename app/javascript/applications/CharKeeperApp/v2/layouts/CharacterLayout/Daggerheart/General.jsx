import { createMemo, Show } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, Conditions } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/daggerheart.json';
import { DaggerheartBeastform } from './Beastform';
import { DaggerheartExperience } from './Experience';
import { DaggerheartMechanics } from './Mechanics';

const TRANSLATION = {
  en: {
    level: 'Level',
    characteristics: 'Traits'
  },
  ru: {
    level: 'Уровень',
    characteristics: 'Характеристики'
  },
  es: {
    level: 'Nivel',
    characteristics: 'Rasgos'
  }
}

export const DaggerheartGeneral = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales['daggerheart'];
    if (providerLocale && providerLocale.includes(`${locale()}-`)) return providerLocale;

    return locale();
  });

  const traits = () => props.character.modified_traits || {};

  const traitItems = createMemo(() => Object.entries(config.traits).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, currentLocale())
  })));

  return (
    <CharacterIdentity
      {...props}
      description={props.character.names?.ancestry_name}
      additional={props.character.names?.community_name}
    >
      <CharacterAttributes
        character={props.character}
        title={i18n().characteristics}
        items={traitItems()}
        values={props.character.traits || {}}
        displayValues={traits()}
        field="traits"
        primarySlug={props.character.spellcast_traits?.[0]}
        scenarioFor={(slug) => ({
          provider: 'daggerheart',
          command: `/check attr ${slug}`,
          title: localize(config.traits[slug].name, currentLocale()),
          bonus: traits()[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <DaggerheartExperience character={props.character} onReplaceCharacter={props.onReplaceCharacter} />
      <Show when={props.character.can_have_beastform}>
        <DaggerheartBeastform character={props.character} onReloadCharacter={props.onReloadCharacter} />
      </Show>
      <Show when={Object.keys(props.character.mechanic_items || {}).length > 0}>
        <DaggerheartMechanics character={props.character} onReloadCharacter={props.onReloadCharacter} />
      </Show>
    </CharacterIdentity>
  );
}
