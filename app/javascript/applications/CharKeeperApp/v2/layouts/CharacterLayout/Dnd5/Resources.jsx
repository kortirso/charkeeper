import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import {
  CharacterDieResource, CharacterHealth, CharacterResourceBar, CharacterResourceSection, CharacterResourceSlots,
  CharacterToggleResource, Checkbox, RestButton, CharacterKeyStats
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, readFromCache, writeToCache, signed } from '../../../helpers';
import { changeCharacterHealthRequest, updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    active: 'Available',
    bardic: 'Bardic inspiration',
    decreaseDie: 'Decrease die',
    deathFailure: 'Death failures',
    deathSuccess: 'Death successes',
    heroic: 'Heroic inspiration',
    hitDice: 'Hit dice',
    inactive: 'Unavailable',
    increaseDie: 'Increase die',
    showBardic: 'Show Bardic inspiration',
    armorClass: 'Armor class',
    burrowSpeed: 'Burrow speed',
    climbSpeed: 'Climb speed',
    flightSpeed: 'Flight speed',
    initiative: 'Initiative',
    proficiency: 'Proficiency bonus',
    speed: 'Speed',
    swimSpeed: 'Swim speed'
  },
  ru: {
    active: 'Есть',
    bardic: 'Бардовское вдохновение',
    decreaseDie: 'Уменьшить кость',
    deathFailure: 'Провалы при смерти',
    deathSuccess: 'Успехи при смерти',
    heroic: 'Героическое вдохновение',
    hitDice: 'Кости здоровья',
    inactive: 'Нет',
    increaseDie: 'Увеличить кость',
    showBardic: 'Показывать бардовское вдохновение',
    armorClass: 'Класс брони',
    burrowSpeed: 'Скорость рытья',
    climbSpeed: 'Скорость лазания',
    flightSpeed: 'Скорость полёта',
    initiative: 'Инициатива',
    proficiency: 'Бонус мастерства',
    speed: 'Скорость',
    swimSpeed: 'Скорость плавания'
  },
  es: {
    active: 'Disponible',
    bardic: 'Inspiración bárdica',
    decreaseDie: 'Reducir dado',
    deathFailure: 'Fallos de muerte',
    deathSuccess: 'Éxitos de muerte',
    heroic: 'Inspiración heroica',
    hitDice: 'Dados de golpe',
    inactive: 'No disponible',
    increaseDie: 'Aumentar dado',
    showBardic: 'Mostrar inspiración bárdica',
    armorClass: 'Clase de armadura',
    burrowSpeed: 'Velocidad de excavación',
    climbSpeed: 'Velocidad de trepar',
    flightSpeed: 'Velocidad de vuelo',
    initiative: 'Iniciativa',
    proficiency: 'Bonificador de competencia',
    speed: 'Velocidad',
    swimSpeed: 'Velocidad de nado',
  }
};

const SETTINGS_CACHE_NAME = 'DndStaticSettings';

export const DndResources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const [bardicDie, setBardicDie] = createSignal(6);
  const [showBardic, setShowBardic] = createSignal(true);

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const health = () => props.character.health || {};
  const deathSaves = () => props.character.death_saving_throws || {};
  const bardicActive = () => props.character.bardic_inspiration !== null
    && props.character.bardic_inspiration !== undefined;

  createEffect(() => {
    if (bardicActive()) setBardicDie(props.character.bardic_inspiration);
  });

  createEffect(() => {
    readFromCache(SETTINGS_CACHE_NAME).then((value) => {
      setShowBardic(value === null || value === undefined || value.split(',').includes('showBardic'));
    });
  });

  const additionalSpeeds = createMemo(() => Object.entries(props.character.speeds || {})
    .map(([slug, value]) => `${{
      burrow: i18n().burrowSpeed,
      swim: i18n().swimSpeed,
      flight: i18n().flightSpeed,
      climb: i18n().climbSpeed
    }[slug] || slug} ${value}`)
    .join(' · '));

  const keyStats = createMemo(() => [
    { name: i18n().proficiency, value: signed(props.character.proficiency_bonus) },
    { name: i18n().armorClass, value: props.character.armor_class },
    {
      name: i18n().initiative,
      value: signed(props.character.initiative),
      scenario: {
        provider: props.character.provider,
        command: '/check initiative empty',
        title: i18n().initiative,
        bonus: props.character.initiative
      }
    },
    { name: i18n().speed, value: props.character.speed, detail: additionalSpeeds() }
  ]);

  const replaceCharacter = (result, onSuccess) => performResponse(
    result,
    function() { // eslint-disable-line solid/reactivity
      props.onReplaceCharacter(result.character);
      onSuccess?.();
    }
  );

  const updateCharacter = async (payload, onSuccess) => {
    const result = await updateCharacterAttributesRequest(
      appState.accessToken, props.character.provider, props.character.id, payload
    );
    replaceCharacter(result, onSuccess);
  };

  const changeHealth = async (value) => {
    const result = await changeCharacterHealthRequest(appState.accessToken, 'dnd5', props.character.id, value);
    replaceCharacter(result);
  };

  const changeDeathSave = (slug, value) => updateCharacter({
    death_saving_throws: { ...deathSaves(), [slug]: value }
  });

  const changeTemporaryHealth = (direction) => updateCharacter({
    health: { ...health(), temp: Math.max(0, Number(health().temp || 0) + direction) }
  });

  const toggleShowBardic = (value) => {
    setShowBardic(value);
    writeToCache(SETTINGS_CACHE_NAME, value ? 'showBardic' : '');
  };

  const changeBardicDie = (value) => {
    setBardicDie(value);
    if (bardicActive()) updateCharacter({ bardic_inspiration: value });
  };

  const changeHitDie = (dice, maximum, direction) => {
    const spent = Number(props.character.spent_hit_dice?.[dice] || 0);
    const nextSpent = Math.min(Number(maximum), Math.max(0, spent - direction));

    return updateCharacter({
      spent_hit_dice: { ...props.character.spent_hit_dice, [dice]: nextSpent }
    });
  };

  return (
    <section class="character-health-resources">
      <div class="dnd-key-stats">
        <CharacterKeyStats raised items={keyStats()} onOpenRoll={props.onOpenRoll} />
      </div>
      <CharacterHealth
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        value={health().current}
        maximum={health().max}
        temporary={health().temp}
        onMaximumChange={(max, onSuccess) => updateCharacter({
          health: { temp: 0, ...health(), max, current: Math.min(health().current, max) }
        }, onSuccess)}
        onDamage={(value) => changeHealth(-value)}
        onHeal={Number(health().current || 0) < Number(health().max || 0) ? changeHealth : undefined}
        onTemporaryDecrease={Number(health().temp || 0) > 0 ? () => changeTemporaryHealth(-1) : undefined}
        onTemporaryIncrease={() => changeTemporaryHealth(1)}
      />
      <CharacterResourceSection
        settings={
          <div class="character-resource-settings">
            <Checkbox
              checked={showBardic()}
              label={i18n().showBardic}
              onChange={toggleShowBardic}
            />
          </div>
        }
      >
        <CharacterResourceSlots
          label={i18n().deathSuccess}
          value={deathSaves().success || 0}
          maximum={3}
          onChange={(value) => changeDeathSave('success', value)}
        />
        <CharacterResourceSlots
          label={i18n().deathFailure}
          value={deathSaves().failure || 0}
          maximum={3}
          onChange={(value) => changeDeathSave('failure', value)}
        />
        <CharacterToggleResource
          label={i18n().heroic}
          active={props.character.heroic_inspiration}
          activeLabel={i18n().active}
          inactiveLabel={i18n().inactive}
          onToggle={(value) => updateCharacter({ heroic_inspiration: value })}
        />
        <Show when={showBardic()}>
          <CharacterDieResource
            label={i18n().bardic}
            die={bardicDie()}
            active={bardicActive()}
            activeLabel={i18n().active}
            inactiveLabel={i18n().inactive}
            minimum={6}
            maximum={12}
            decreaseLabel={i18n().decreaseDie}
            increaseLabel={i18n().increaseDie}
            onChangeDie={changeBardicDie}
            onToggle={(value) => updateCharacter({ bardic_inspiration: value ? bardicDie() : null })}
          />
        </Show>
        <For each={Object.entries(props.character.hit_dice || {}).filter(([, maximum]) => Number(maximum) > 0)}>
          {([dice, maximum]) => {
            const available = () => Number(maximum) - Number(props.character.spent_hit_dice?.[dice] || 0);

            return (
              <CharacterResourceBar
                track={false}
                label={`${i18n().hitDice} · d${dice}`}
                value={available()}
                maximum={maximum}
                decreaseLabel={i18n().decreaseDie}
                increaseLabel={i18n().increaseDie}
                onDecrease={available() > 0 ? () => changeHitDie(dice, maximum, -1) : undefined}
                onIncrease={available() < Number(maximum) ? () => changeHitDie(dice, maximum, 1) : undefined}
              />
            );
          }}
        </For>
      </CharacterResourceSection>
    </section>
  );
};
