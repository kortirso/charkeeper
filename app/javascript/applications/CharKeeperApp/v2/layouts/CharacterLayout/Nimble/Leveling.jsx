import { batch, createMemo, createSignal, Show } from 'solid-js';

import { Button, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import config from '../../../data/nimble.json';

const TRANSLATION = {
  en: {
    level: 'Current level',
    advance: 'Advance to level',
    confirm: 'Confirm level',
    max: 'Maximum level reached',
    subclass: 'Subclass',
    hp: 'Maximum HP gained',
    hitDie: 'Roll',
    fixedHp: 'Fixed',
    save: 'Save subclass'
  },
  ru: {
    level: 'Текущий уровень',
    advance: 'Повысить уровень до',
    confirm: 'Подтвердить уровень',
    max: 'Достигнут максимальный уровень',
    subclass: 'Подкласс',
    hp: 'Прирост максимума хитов',
    hitDie: 'Кость хитов',
    fixedHp: 'Фиксировано',
    save: 'Сохранить подкласс'
  },
  es: {
    level: 'Nivel actual',
    advance: 'Subir al nivel',
    confirm: 'Confirmar nivel',
    max: 'Nivel máximo alcanzado',
    subclass: 'Subclase',
    hp: 'PG máximos ganados',
    hitDie: 'Dado de golpe',
    fixedHp: 'Fijo',
    save: 'Guardar subclase'
  }
};

const FIXED_HP = { 4: 3, 6: 4, 8: 5, 10: 7, 12: 8 };

export const NimbleLeveling = (props) => {
  const [armed, setArmed] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [subclass, setSubclass] = createSignal(undefined);
  const [hp, setHp] = createSignal(undefined);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const subclasses = createMemo(() => Object.fromEntries(
    Object.entries(config.classes[props.character.main_class]?.subclasses || {})
      .map(([slug, value]) => [slug, localize(value.name, locale())])
  ));
  const nextLevel = () => props.character.level + 1;
  const hitDie = () => Number(props.character.hit_die) || 0;
  const fixedHp = () => FIXED_HP[hitDie()];
  const hpChoice = () => hp() ?? (fixedHp() ? 'fixed' : undefined);
  const hpValue = () => hpChoice() === 'fixed' ? fixedHp() : Number(hpChoice());
  const hpOptions = createMemo(() => {
    const rolls = Array.from({ length: hitDie() }, (_, index) => `+${index + 1}`);
    return {
      ...(fixedHp() ? { fixed: `${i18n().fixedHp} +${fixedHp()}` } : {}),
      ...Object.fromEntries(rolls.map((roll) => [roll, roll]))
    };
  });

  const changeSubclass = (value) => {
    setSubclass(value);
    setArmed(false);
  };

  const changeHp = (value) => {
    setHp(value);
    setArmed(false);
  };

  const save = async (payload) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await updateCharacterAttributesRequest(appState.accessToken, 'nimble', props.character.id, payload);
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          batch(() => {
            props.onReplaceCharacter(result.character);
            setArmed(false);
            setHp(undefined);
          });
          props.onCharacterUpdated?.(result.character);
        }
      );
    } finally {
      setPending(false);
    }
  };

  const levelUp = () => {
    if (!armed()) {
      setArmed(true);
      return;
    }

    return save({
      level: nextLevel(),
      health: { ...props.character.health, max: Number(props.character.health.max) + hpValue() }
    });
  };

  return (
    <div class="leveling-form">
      <div class="leveling-summary">
        <div><span>{i18n().level}</span><strong>{props.character.level}</strong></div>
        <Show when={props.character.subclass}>
          <div><span>{i18n().subclass}</span><strong>{subclasses()[props.character.subclass] || props.character.subclass}</strong></div>
        </Show>
      </div>
      <Show when={props.character.level >= 3 && !props.character.subclass && Object.keys(subclasses()).length > 0}>
        <div class="leveling-dependent-fields">
          <Select label={i18n().subclass} options={subclasses()} value={subclass()} disabled={pending()} onChange={changeSubclass} />
          <Button variant="secondary" disabled={!subclass() || pending()} onClick={() => save({ subclass: subclass() })}>
            {i18n().save}
          </Button>
        </div>
      </Show>
      <Show when={props.character.level < 20}>
        <Select
          label={`${i18n().hp} · ${i18n().hitDie} 1d${hitDie()}`}
          options={hpOptions()}
          value={hpChoice()}
          disabled={pending() || !hitDie()}
          onChange={changeHp}
        />
      </Show>
      <div class="leveling-actions">
        <Button disabled={pending() || props.character.level >= 20 || !hpValue()} onClick={levelUp}>
          {props.character.level >= 20 ? i18n().max : `${armed() ? i18n().confirm : i18n().advance} ${nextLevel()}`}
        </Button>
      </div>
    </div>
  );
};
