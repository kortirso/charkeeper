import { createMemo, For } from 'solid-js';

import { CharacterHealth, CharacterResourceBar, CharacterResourceSection, RestButton } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    decrease: 'Decrease',
    grit: 'Grit',
    increase: 'Increase',
    mana: 'Mana',
    rest: 'Rest points'
  },
  ru: {
    decrease: 'Уменьшить',
    grit: 'Очки решимости',
    increase: 'Увеличить',
    mana: 'Мана',
    rest: 'Очки отдыха'
  },
  es: {
    decrease: 'Reducir',
    grit: 'Puntos de temple',
    increase: 'Aumentar',
    mana: 'Maná',
    rest: 'Puntos de descanso'
  }
};

export const Dc20Resources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};
  const resources = () => [
    ['mana_points', i18n().mana, props.character.mana_points],
    ['rest_points', i18n().rest, props.character.rest_points],
    ['grit_points', i18n().grit, props.character.grit_points]
  ].filter(([, , values]) => values && values.max > 0);

  const updateResource = async (slug, payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, { [slug]: payload });
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
      }
    );
  };

  const damageHealth = (amount) => {
    const temporary = Number(health().temp || 0);
    const absorbed = Math.min(temporary, amount);
    const deathThreshold = Number(health().death_threshold || 0);

    return updateResource('health', {
      ...health(),
      current: Math.max(deathThreshold, Number(health().current || 0) - (amount - absorbed)),
      temp: temporary - absorbed
    });
  };

  const healHealth = (amount) => updateResource('health', {
    ...health(),
    current: Math.min(Number(health().max || 0), Number(health().current || 0) + amount)
  });

  const changeTemporaryHealth = (direction) => updateResource('health', {
    ...health(),
    temp: Math.max(0, Number(health().temp || 0) + direction)
  });

  const changeResource = (slug, direction) => {
    const resource = props.character[slug];

    return updateResource(slug, {
      ...resource,
      current: Math.min(Number(resource.max), Math.max(0, Number(resource.current) + direction))
    });
  };

  return (
    <section class="character-health-resources">
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        temporary={health().temp}
        onDamage={damageHealth}
        onHeal={Number(health().current || 0) < Number(health().max || 0) ? healHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection>
        <For each={resources()}>
          {([slug, label, values]) =>
            <CharacterResourceBar
              label={label}
              value={values.current}
              maximum={values.max}
              decreaseLabel={i18n().decrease}
              increaseLabel={i18n().increase}
              onDecrease={values.current > 0 ? () => changeResource(slug, -1) : undefined}
              onIncrease={values.current < values.max ? () => changeResource(slug, 1) : undefined}
            />
          }
        </For>
      </CharacterResourceSection>
    </section>
  );
};
