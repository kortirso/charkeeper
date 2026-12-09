import { createMemo } from 'solid-js';

import { CharacterHealth, CharacterResourceBar, CharacterResourceSection, CharacterResourceSlots, RestButton } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    decrease: 'Spend',
    hitDice: 'Hit dice',
    increase: 'Restore',
    wounds: 'Wounds'
  },
  ru: {
    decrease: 'Потратить',
    hitDice: 'Кости хитов',
    increase: 'Восстановить',
    wounds: 'Раны'
  },
  es: {
    decrease: 'Gastar',
    hitDice: 'Dados de golpe',
    increase: 'Restaurar',
    wounds: 'Heridas'
  }
};

export const NimbleResources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};
  const availableHitDice = () => Math.max(
    Number(props.character.hit_die_max || 0) - Number(props.character.hit_die_spent || 0), 0
  );

  const updateCharacter = async (payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'nimble', props.character.id, payload);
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

    return updateCharacter({
      health: {
        ...health(),
        current: Math.max(0, Number(health().current || 0) - (amount - absorbed)),
        temp: temporary - absorbed
      }
    });
  };

  const healHealth = (amount) => updateCharacter({
    health: {
      ...health(),
      current: Math.min(Number(health().max || 0), Number(health().current || 0) + amount)
    }
  });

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
        onDamage={damageHealth}
        onHeal={Number(health().current || 0) < Number(health().max || 0) ? healHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection>
        <CharacterResourceSlots
          label={i18n().wounds}
          value={props.character.wounds_spent}
          maximum={props.character.wounds_max}
          onChange={(value) => updateCharacter({ wounds_spent: value })}
        />
        <CharacterResourceBar
          label={`${i18n().hitDice} (d${props.character.hit_die ?? '—'})`}
          value={availableHitDice()}
          maximum={props.character.hit_die_max}
          track={false}
          decreaseLabel={i18n().decrease}
          increaseLabel={i18n().increase}
          onDecrease={availableHitDice() > 0 ? () => updateCharacter({ hit_die_spent: props.character.hit_die_spent + 1 }) : undefined}
          onIncrease={props.character.hit_die_spent > 0 ? () => updateCharacter({ hit_die_spent: props.character.hit_die_spent - 1 }) : undefined}
        />
      </CharacterResourceSection>
    </section>
  );
};
