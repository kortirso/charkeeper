import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterAvatar } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/daggerheart.json';

const TRANSLATION = {
  en: {
    level: 'Level',
    characteristics: 'Traits',
    rollHint: 'Select to roll'
  },
  ru: {
    level: 'Уровень',
    characteristics: 'Характеристики',
    rollHint: 'Нажмите для броска'
  },
  es: {
    level: 'Nivel',
    characteristics: 'Rasgos',
    rollHint: 'Selecciona para tirar'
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

  const subtitle = () => [props.character.names?.ancestry_name, props.character.names?.community_name, props.character.level && `${i18n().level} ${props.character.level}`].filter(Boolean).join(' · ');

  return (
    <section class="character-general">
      <header class="character-identity">
        <CharacterAvatar avatar={props.avatar} />
        <div><h1>{props.character.name}</h1><p>{subtitle()}</p></div>
      </header>
      <CharacterAttributes
        character={props.character}
        title={i18n().characteristics}
        hint={i18n().rollHint}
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
    </section>
  );
}
