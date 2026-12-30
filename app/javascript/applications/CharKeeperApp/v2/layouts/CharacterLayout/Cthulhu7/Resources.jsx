import { createMemo, For } from 'solid-js';

import { CharacterHealth, CharacterResourceBar, CharacterResourceSection } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    decrease: 'Decrease',
    increase: 'Increase',
    luck: 'Luck',
    magic: 'Magic',
    sanity: 'Sanity'
  },
  ru: {
    decrease: 'Уменьшить',
    increase: 'Увеличить',
    luck: 'Удача',
    magic: 'Магия',
    sanity: 'Рассудок'
  },
  es: {
    decrease: 'Reducir',
    increase: 'Aumentar',
    luck: 'Suerte',
    magic: 'Magia',
    sanity: 'Cordura'
  }
};

export const Cthulhu7Resources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const resources = () => [
    ['luck', i18n().luck, props.character.luck, props.character.luck_max],
    ['magic', i18n().magic, props.character.magic, props.character.magic_max],
    ['sanity', i18n().sanity, props.character.sanity, props.character.sanity_max]
  ];

  const updateCharacter = async (payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'cthulhu7', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
      }
    );
  };

  const changeValue = (slug, amount, maximum) => updateCharacter({
    [slug]: Math.min(Number(maximum || 0), Math.max(0, Number(props.character[slug] || 0) + amount))
  });

  return (
    <section class="character-health-resources">
      <CharacterHealth
        value={props.character.health}
        maximum={props.character.health_max}
        onDamage={(value) => changeValue('health', -value, props.character.health_max)}
        onHeal={Number(props.character.health || 0) < Number(props.character.health_max || 0) ? (value) => changeValue('health', value, props.character.health_max) : undefined}
      />
      <CharacterResourceSection character={props.character} onReplaceCharacter={props.onReplaceCharacter}>
        <For each={resources()}>
          {([slug, label, value, maximum]) =>
            <CharacterResourceBar
              label={label}
              value={value}
              maximum={maximum}
              decreaseLabel={i18n().decrease}
              increaseLabel={i18n().increase}
              onDecrease={value > 0 ? () => changeValue(slug, -1, maximum) : undefined}
              onIncrease={value < maximum ? () => changeValue(slug, 1, maximum) : undefined}
            />
          }
        </For>
      </CharacterResourceSection>
    </section>
  );
};
