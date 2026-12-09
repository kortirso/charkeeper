import { createMemo } from 'solid-js';

import { CharacterHealth, CharacterResourceSection, CharacterResourceSlots, RestButton } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { changeCharacterHealthRequest, updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    dying: 'Dying',
    heroPoints: 'Hero points'
  },
  ru: {
    dying: 'Состояние при смерти',
    heroPoints: 'Очки героизма'
  },
  es: {
    dying: 'Estado moribundo',
    heroPoints: 'Puntos de héroe'
  }
};

export const Pathfinder2Resources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};

  const replaceCharacter = (result) => performResponse(
    result,
    function() { // eslint-disable-line solid/reactivity
      props.onReplaceCharacter(result.character);
    }
  );

  const changeHealth = async (value) => {
    const result = await changeCharacterHealthRequest(appState.accessToken, 'pathfinder2', props.character.id, value);
    replaceCharacter(result);
  };

  const updateCharacter = async (payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'pathfinder2', props.character.id, payload);
    replaceCharacter(result);
  };

  const changeTemporaryHealth = (direction) => updateCharacter({
    health: { ...health(), temp: Math.max(0, Number(health().temp || 0) + direction) }
  });

  return (
    <section class="character-health-resources">
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        temporary={health().temp}
        onDamage={(value) => changeHealth(-value)}
        onHeal={Number(health().current || 0) < Number(health().max || 0) ? changeHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection>
        <CharacterResourceSlots
          label={i18n().dying}
          value={props.character.dying_condition_value || 0}
          maximum={props.character.max_dying || 4}
          onChange={(value) => updateCharacter({ dying_condition_value: value })}
        />
        <CharacterResourceSlots
          label={i18n().heroPoints}
          value={props.character.hero_points || 0}
          maximum={3}
          onChange={(value) => updateCharacter({ hero_points: value })}
        />
      </CharacterResourceSection>
    </section>
  );
};
