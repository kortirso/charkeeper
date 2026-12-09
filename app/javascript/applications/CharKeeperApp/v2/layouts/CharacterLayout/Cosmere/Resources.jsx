import { createMemo } from 'solid-js';

import { CharacterHealth, CharacterResourceBar, CharacterResourceSection, RestButton } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    decrease: 'Decrease',
    focus: 'Focus',
    increase: 'Increase',
    investiture: 'Investiture'
  },
  ru: {
    decrease: 'Уменьшить',
    focus: 'Фокус',
    increase: 'Увеличить',
    investiture: 'Инвеститура'
  },
  es: {
    decrease: 'Reducir',
    focus: 'Enfoque',
    increase: 'Aumentar',
    investiture: 'Investidura'
  }
};

export const CosmereResources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const updateCharacter = async (payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'cosmere', props.character.id, payload);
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
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={props.character.health}
        maximum={props.character.health_max}
        onDamage={(value) => changeValue('health', -value, props.character.health_max)}
        onHeal={Number(props.character.health || 0) < Number(props.character.health_max || 0) ? (value) => changeValue('health', value, props.character.health_max) : undefined}
      />
      <CharacterResourceSection>
        <CharacterResourceBar
          label={i18n().focus}
          value={props.character.focus}
          maximum={props.character.focus_max}
          decreaseLabel={i18n().decrease}
          increaseLabel={i18n().increase}
          onDecrease={props.character.focus > 0 ? () => changeValue('focus', -1, props.character.focus_max) : undefined}
          onIncrease={props.character.focus < props.character.focus_max ? () => changeValue('focus', 1, props.character.focus_max) : undefined}
        />
        <CharacterResourceBar
          controls
          label={i18n().investiture}
          value={props.character.investiture}
          maximum={props.character.investiture_max}
          decreaseLabel={i18n().decrease}
          increaseLabel={i18n().increase}
          onDecrease={props.character.investiture > 0 ? () => changeValue('investiture', -1, props.character.investiture_max) : undefined}
          onIncrease={props.character.investiture < props.character.investiture_max ? () => changeValue('investiture', 1, props.character.investiture_max) : undefined}
        />
      </CharacterResourceSection>
    </section>
  );
};
