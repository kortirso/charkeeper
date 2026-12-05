import { createMemo } from 'solid-js';

import { CharacterResourceStat } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    defense: 'Defense',
    maximumHealth: 'Maximum health'
  },
  ru: {
    defense: 'Защита',
    maximumHealth: 'Максимальное здоровье'
  },
  es: {
    defense: 'Defensa',
    maximumHealth: 'Salud máxima'
  }
};

export const FalloutResources = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  return (
    <section class="character-resources">
      <div class="character-resource-stats">
        <CharacterResourceStat label={i18n().maximumHealth} value={props.character.max_health} />
        <CharacterResourceStat label={i18n().defense} value={props.character.defense} />
      </div>
    </section>
  );
};
