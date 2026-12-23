import { createEffect, createMemo, createSignal, Show } from 'solid-js';

import {
  CharacterDieResource, CharacterResourceSection, CharacterResourceSlots, Checkbox, RestButton, CharacterKeyStats
} from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse, readFromCache, writeToCache } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    active: 'Available',
    armorSlots: 'Armor slots',
    decreaseDie: 'Decrease die',
    health: 'Wounds',
    hope: 'Hope',
    inactive: 'Unavailable',
    increaseDie: 'Increase die',
    major: 'Major damage',
    majorDamage: 'Mark 2 wounds',
    minor: 'Minor damage',
    minorDamage: 'Mark 1 wound',
    rallyDie: 'Rally die',
    severe: 'Severe damage',
    severeDamage: 'Mark 3 wounds',
    showRallyDie: 'Show Rally die',
    stress: 'Stress',
    armorScore: 'Armor score',
    evasion: 'Evasion',
    proficiency: 'Proficiency'
  },
  ru: {
    active: 'Есть',
    armorSlots: 'Слоты брони',
    decreaseDie: 'Уменьшить кость',
    health: 'Раны',
    hope: 'Надежда',
    inactive: 'Нет',
    increaseDie: 'Увеличить кость',
    major: 'Ощутимый урон',
    majorDamage: '2 раны',
    minor: 'Малый урон',
    minorDamage: '1 рана',
    rallyDie: 'Кость сплочения',
    severe: 'Тяжёлый урон',
    severeDamage: '3 раны',
    showRallyDie: 'Показывать кость сплочения',
    stress: 'Стресс',
    armorScore: 'Ячейки брони',
    evasion: 'Уклонение',
    proficiency: 'Мастерство'
  },
  es: {
    active: 'Disponible',
    armorSlots: 'Ranuras de armadura',
    decreaseDie: 'Reducir dado',
    health: 'Heridas',
    hope: 'Esperanza',
    inactive: 'No disponible',
    increaseDie: 'Aumentar dado',
    major: 'Daño mayor',
    majorDamage: 'Marca 2 heridas',
    minor: 'Daño menor',
    minorDamage: 'Marca 1 herida',
    rallyDie: 'Dado de arenga',
    severe: 'Daño severo',
    severeDamage: 'Marca 3 heridas',
    showRallyDie: 'Mostrar dado de arenga',
    stress: 'Estrés',
    armorScore: 'Puntuación de armadura',
    evasion: 'Evasión',
    proficiency: 'Competencia'
  }
};

const SETTINGS_CACHE_NAME = 'DaggerheartStaticSettings';

export const DaggerheartResources = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const [rallyDie, setRallyDie] = createSignal(6);
  const [showRallyDie, setShowRallyDie] = createSignal(true);

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const thresholds = () => props.character.damage_thresholds || {};
  const rallyActive = () => props.character.rally_dice !== null && props.character.rally_dice !== undefined;

  createEffect(() => {
    if (rallyActive()) setRallyDie(props.character.rally_dice);
  });

  createEffect(() => {
    readFromCache(SETTINGS_CACHE_NAME).then((value) => {
      setShowRallyDie(value === null || value === undefined || value.split(',').includes('showRallyDice'));
    });
  });

  const keyStats = createMemo(() => [
    { name: i18n().proficiency, value: props.character.proficiency },
    { name: i18n().evasion, value: props.character.evasion },
    { name: i18n().armorScore, value: props.character.armor_score }
  ]);

  const minorThreshold = () => {
    if (thresholds().major <= 1) return '—';
    if (thresholds().major === 2) return 1;

    return `1–${thresholds().major - 1}`;
  };

  const majorThreshold = () => {
    if (!thresholds().major) return '—';
    if (thresholds().severe > thresholds().major + 1) return `${thresholds().major}–${thresholds().severe - 1}`;

    return thresholds().major;
  };

  const updateCharacter = async (payload) => {
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'daggerheart', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
      }
    );
  };

  const toggleShowRallyDie = (value) => {
    setShowRallyDie(value);
    writeToCache(SETTINGS_CACHE_NAME, value ? 'showRallyDice' : '');
  };

  const changeRallyDie = (value) => {
    setRallyDie(value);
    if (rallyActive()) updateCharacter({ rally_dice: value });
  };

  return (
    <>
      <CharacterKeyStats raised items={keyStats()} />
      <CharacterResourceSection
        action={<RestButton character={props.character} onReloadCharacter={props.onReloadCharacter} onReplaceCharacter={props.onReplaceCharacter} />}
        settings={
          <div class="character-resource-settings">
            <Checkbox
              checked={showRallyDie()}
              label={i18n().showRallyDie}
              onChange={toggleShowRallyDie}
            />
          </div>
        }
        before={
          <div class="character-damage-thresholds">
            <div><span>{i18n().minor}</span><strong>{minorThreshold()}</strong><small>{i18n().minorDamage}</small></div>
            <div><span>{i18n().major}</span><strong>{majorThreshold()}</strong><small>{i18n().majorDamage}</small></div>
            <div><span>{i18n().severe}</span><strong>{thresholds().severe ? `${thresholds().severe}+` : '—'}</strong><small>{i18n().severeDamage}</small></div>
          </div>
        }
      >
        <CharacterResourceSlots
          label={i18n().health}
          value={props.character.health_marked}
          maximum={props.character.health_max}
          onChange={(value) => updateCharacter({ health_marked: value })}
        />
        <CharacterResourceSlots
          label={i18n().stress}
          value={props.character.stress_marked}
          maximum={props.character.stress_max}
          onChange={(value) => updateCharacter({ stress_marked: value })}
        />
        <CharacterResourceSlots
          label={i18n().hope}
          value={props.character.hope_marked}
          maximum={props.character.hope_max}
          disabled={props.character.scarred_hope}
          onChange={(value) => updateCharacter({ hope_marked: value })}
        />
        <CharacterResourceSlots
          label={i18n().armorSlots}
          value={props.character.spent_armor_slots}
          maximum={props.character.armor_slots}
          onChange={(value) => updateCharacter({ spent_armor_slots: value })}
        />
        <Show when={showRallyDie()}>
          <CharacterDieResource
            label={i18n().rallyDie}
            die={rallyDie()}
            active={rallyActive()}
            activeLabel={i18n().active}
            inactiveLabel={i18n().inactive}
            minimum={6}
            maximum={8}
            decreaseLabel={i18n().decreaseDie}
            increaseLabel={i18n().increaseDie}
            onChangeDie={changeRallyDie}
            onToggle={(value) => updateCharacter({ rally_dice: value ? rallyDie() : null })}
          />
        </Show>
      </CharacterResourceSection>
    </>
  );
};
