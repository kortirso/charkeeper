import { createMemo } from 'solid-js';

import {
  CharacterHealth, CharacterResourceSection, CharacterResourceSlots, RestButton, CharacterKeyStats
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, signed } from '../../../helpers';
import { changeCharacterHealthRequest, updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    dying: 'Dying',
    heroPoints: 'Hero points',
    armorClass: 'Armor class',
    burrowSpeed: 'Burrow speed',
    classDc: 'Class DC',
    climbSpeed: 'Climb speed',
    flySpeed: 'Fly speed',
    perception: 'Perception',
    speed: 'Speed',
    swimSpeed: 'Swim speed'
  },
  ru: {
    dying: 'Состояние при смерти',
    heroPoints: 'Очки героизма',
    armorClass: 'Класс брони',
    burrowSpeed: 'Скорость рытья',
    classDc: 'Классовая сложность',
    climbSpeed: 'Скорость лазания',
    flySpeed: 'Скорость полёта',
    perception: 'Внимание',
    speed: 'Скорость',
    swimSpeed: 'Скорость плавания'
  },
  es: {
    dying: 'Estado moribundo',
    heroPoints: 'Puntos de héroe',
    armorClass: 'Clase de armadura',
    burrowSpeed: 'Velocidad de excavar',
    classDc: 'CD de clase',
    climbSpeed: 'Velocidad de trepar',
    flySpeed: 'Velocidad de vuelo',
    perception: 'Percepción',
    speed: 'Velocidad',
    swimSpeed: 'Velocidad de nado'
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

  const additionalSpeeds = createMemo(() => Object.entries(props.character.speeds || {})
    .map(([slug, value]) => `${{
      swim: i18n().swimSpeed,
      fly: i18n().flySpeed,
      climb: i18n().climbSpeed,
      burrow: i18n().burrowSpeed
    }[slug] || slug} ${value}`)
    .join(' · '));

  const keyStats = createMemo(() => [
    { name: i18n().armorClass, value: props.character.armor_class },
    { name: i18n().classDc, value: props.character.class_dc },
    {
      name: i18n().perception,
      value: signed(props.character.perception),
      scenario: {
        provider: 'pathfinder2',
        command: '/check initiative empty',
        title: i18n().perception,
        bonus: props.character.perception
      }
    },
    { name: i18n().speed, value: props.character.speed, detail: additionalSpeeds() }
  ]);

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
      <CharacterKeyStats raised items={keyStats()} onOpenRoll={props.onOpenRoll} />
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
      <CharacterResourceSection character={props.character} onReplaceCharacter={props.onReplaceCharacter}>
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
