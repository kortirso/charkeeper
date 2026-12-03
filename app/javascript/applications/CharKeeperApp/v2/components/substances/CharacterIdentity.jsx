import { createMemo } from 'solid-js';

import { CharacterAvatar } from '../../components';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    level: 'Level'
  },
  ru: {
    level: 'Уровень'
  },
  es: {
    level: 'Nivel'
  }
};

export const CharacterIdentity = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const subtitle = () => [
    props.description,
    props.additional,
    props.character.level && `${i18n().level} ${props.character.level}`
  ].filter(Boolean).join(' · ');

  return (
    <section class="character-general">
      <header class="character-identity">
        <CharacterAvatar avatar={props.avatar} />
        <div><h1>{props.character.name}</h1><p>{subtitle()}</p></div>
      </header>
      {props.children}
    </section>
  );
};
