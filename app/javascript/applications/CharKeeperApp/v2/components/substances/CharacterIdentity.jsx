import { createMemo, Show } from 'solid-js';

import { CharacterAvatar } from '../../components';
import { Edit } from '../../assets';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    level: 'Level',
    settings: 'Character settings'
  },
  ru: {
    level: 'Уровень',
    settings: 'Настройки персонажа'
  },
  es: {
    level: 'Nivel',
    settings: 'Configuración del personaje'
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
        <CharacterAvatar avatar={props.avatar || props.character.avatar} />
        <div class="character-identity-content"><h1>{props.character.name}</h1><p>{subtitle()}</p></div>
        <Show when={props.onOpenSettings}>
          <button
            type="button"
            class="character-settings-trigger"
            aria-label={i18n().settings}
            title={i18n().settings}
            onClick={() => props.onOpenSettings()}
          >
            <Edit size={18} />
          </button>
        </Show>
      </header>
      {props.children}
    </section>
  );
};
