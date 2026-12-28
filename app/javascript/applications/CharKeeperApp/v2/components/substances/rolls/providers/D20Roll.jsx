import { createMemo, createSignal, For, onMount, Show, batch } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest, createCharacterRollsRequest } from '../api';
import { buildD20Command } from '../commands';
import { RollDicePicker } from '../RollDicePicker';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    additionalDice: 'Additional d20s',
    bonusDice: 'Additional dice',
    advantage: 'Advantage',
    criticalFailure: 'Critical failure',
    criticalSuccess: 'Critical success',
    disadvantage: 'Disadvantage',
    helpDie: 'Help die',
    mode: 'Roll mode',
    normal: 'Normal',
    result: 'Result',
    reroll: 'Reroll this die',
    removeDie: 'Remove this die',
    roll: 'Roll',
    situationalBonus: 'Situational modifier'
  },
  ru: {
    additionalDice: 'Дополнительные d20',
    bonusDice: 'Дополнительные кубы',
    advantage: 'Преимущество',
    criticalFailure: 'Критический провал',
    criticalSuccess: 'Критический успех',
    disadvantage: 'Помеха',
    helpDie: 'Куб помощи',
    mode: 'Режим броска',
    normal: 'Обычный',
    result: 'Результат',
    reroll: 'Перебросить этот куб',
    removeDie: 'Убрать этот куб',
    roll: 'Бросить',
    situationalBonus: 'Ситуативный модификатор'
  },
  es: {
    additionalDice: 'D20 adicionales',
    bonusDice: 'Dados adicionales',
    advantage: 'Ventaja',
    criticalFailure: 'Fallo crítico',
    criticalSuccess: 'Éxito crítico',
    disadvantage: 'Desventaja',
    helpDie: 'Dado de ayuda',
    mode: 'Modo de tirada',
    normal: 'Normal',
    result: 'Resultado',
    reroll: 'Volver a tirar este dado',
    removeDie: 'Quitar este dado',
    roll: 'Tirar',
    situationalBonus: 'Modificador situacional'
  }
};

const initialMode = (value) => value > 0 ? 'advantage' : value < 0 ? 'disadvantage' : 'normal';

export const D20Roll = (props) => {
  const initialAdvantage = Number(props.scenario.initialAdvantage || 0); // eslint-disable-line solid/reactivity
  const [mode, setMode] = createSignal(initialMode(initialAdvantage));
  const [additionalDice, setAdditionalDice] = createSignal(Math.max(Math.abs(initialAdvantage), 1));
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [bonusDice, setBonusDice] = createSignal([]);
  const [helpDie, setHelpDie] = createSignal();
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const maxAdvantage = () => Number(props.scenario.maxAdvantage || 1);
  const allowsBonusDice = () => ['dnd5', 'dnd2024'].includes(props.scenario.provider);
  const allowsHelpDie = () => props.scenario.provider === 'dc20';
  const rollCount = () => mode() === 'normal' ? 0 : additionalDice();
  const modes = createMemo(() => [
    { value: 'disadvantage', label: i18n().disadvantage },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().advantage }
  ]);
  const totalBonus = () => Number(props.scenario.bonus || 0) + Number(situationalBonus() || 0);
  const statusLabel = () => {
    if (result()?.status === 'crit_success') return i18n().criticalSuccess;
    if (result()?.status === 'crit_failure') return i18n().criticalFailure;
    return null;
  };

  const resetResult = () => setResult(undefined);

  const changeMode = (value) => batch(() => {
    setMode(value);
    resetResult();
  });

  const changeAdditionalDice = (value) => batch(() => {
    const nextValue = Math.min(Math.max(Number(value) || 1, 1), maxAdvantage());
    setAdditionalDice(nextValue);
    resetResult();
  });

  const changeSituationalBonus = (value) => batch(() => {
    setSituationalBonus(Number(value));
    resetResult();
  });

  const addHelpDie = (type) => batch(() => {
    setHelpDie(type);
    resetResult();
  });

  const calculateResult = (rolls) => {
    const checkRolls = allowsHelpDie() && helpDie() ? rolls.slice(0, -1) : rolls;
    const helpBonus = allowsHelpDie() && helpDie() ? Number(rolls.at(-1)?.[1] || 0) : 0;
    const values = checkRolls.map((roll) => roll[1]);
    const finalRoll = mode() === 'advantage' ? Math.max(...values) : mode() === 'disadvantage' ? Math.min(...values) : values[0];
    return {
      ...result(),
      rolls,
      final_roll: finalRoll,
      total: finalRoll + totalBonus() + helpBonus + (result()?.bonus_rolls || []).reduce((sum, roll) => sum + roll[1], 0),
      status: finalRoll === 20 ? 'crit_success' : finalRoll === 1 ? 'crit_failure' : null
    };
  };

  const requestRoll = async (command) => {
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    return response.result?.[0]?.result;
  };

  const performRoll = async () => {
    setPending(true);
    const command = buildD20Command({
      baseCommand: props.scenario.command,
      bonus: totalBonus(),
      mode: mode(),
      count: rollCount(),
      helpDie: allowsHelpDie() ? helpDie() : undefined
    });

    if (allowsBonusDice() && bonusDice().length > 0) {
      const response = await createCharacterRollsRequest(
        appState.accessToken,
        props.character.id,
        [command, ...bonusDice().map((die) => `/roll ${die.toLowerCase()}`)]
      );
      const rollResult = response.result?.[0]?.result;
      const bonusRolls = response.result?.slice(1).map((item) => item.result?.rolls?.[0]).filter(Boolean) || [];
      if (rollResult) {
        const nextResult = {
          ...rollResult,
          bonus_rolls: bonusRolls,
          total: rollResult.total + bonusRolls.reduce((sum, roll) => sum + roll[1], 0)
        };
        setResult(nextResult);
        setPending(false);
        return nextResult;
      }
    } else {
      const rollResult = await requestRoll(command);
      if (rollResult) {
        setResult(rollResult);
        setPending(false);
        return rollResult;
      }
    }
    setPending(false);
    return undefined;
  };

  const rerollDie = async (index) => {
    setPending(true);
    const reroll = await requestRoll('/roll d20');
    if (reroll?.rolls?.[0]) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll.rolls[0] : roll);
      setResult(calculateResult(rolls));
    }
    setPending(false);
  };

  const addBonusDie = (type) => batch(() => {
    setBonusDice((currentDice) => [...currentDice, type]);
    resetResult();
  });

  const removeBonusDie = (index) => batch(() => {
    setBonusDice((currentDice) => currentDice.filter((_, dieIndex) => dieIndex !== index));
    resetResult();
  });

  const rerollBonusDie = async (index) => {
    setPending(true);
    const reroll = await requestRoll(`/roll ${result().bonus_rolls[index][0]}`);
    if (reroll?.rolls?.[0]) {
      const bonusRolls = result().bonus_rolls.map((roll, rollIndex) => rollIndex === index ? reroll.rolls[0] : roll);
      const previousBonus = result().bonus_rolls.reduce((sum, roll) => sum + roll[1], 0);
      const nextBonus = bonusRolls.reduce((sum, roll) => sum + roll[1], 0);
      setResult({ ...result(), bonus_rolls: bonusRolls, total: result().total - previousBonus + nextBonus });
    }
    setPending(false);
  };

  const handleBonusDieClick = (index) => result() ? rerollBonusDie(index) : removeBonusDie(index);

  onMount(() => props.onReady?.(performRoll));

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show
          when={result()}
          fallback={
            <For each={Array.from({ length: rollCount() + 1 })}>
              {(_, index) =>
                <RollDie
                  disabled
                  type="D20"
                  mode={index() > 0 ? (mode() === 'advantage' ? 'adv' : 'dis') : null}
                />
              }
            </For>
          }
        >
          <For each={result().rolls}>
            {(roll, index) =>
              <RollDie
                type={allowsHelpDie() && helpDie() && index() === result().rolls.length - 1 ? helpDie() : roll[0]}
                value={roll[1]}
                discarded={!(allowsHelpDie() && helpDie() && index() === result().rolls.length - 1) && roll[1] !== result().final_roll}
                disabled={pending()}
                onReroll={allowsHelpDie() && helpDie() && index() === result().rolls.length - 1 ? undefined : () => rerollDie(index())}
                ariaLabel={i18n().reroll}
                title={i18n().reroll}
              />
            }
          </For>
        </Show>
        <For each={result()?.bonus_rolls || bonusDice()}>
          {(roll, index) =>
            <RollDie
              type={result() ? roll[0] : roll}
              value={result() ? roll[1] : undefined}
              disabled={pending()}
              onReroll={() => handleBonusDieClick(index())}
              ariaLabel={result() ? i18n().reroll : i18n().removeDie}
              title={result() ? i18n().reroll : i18n().removeDie}
            />
          }
        </For>
        <Show when={allowsHelpDie() && helpDie() && !result()}>
          <RollDie
            type={helpDie()}
            onReroll={() => setHelpDie()}
            ariaLabel={i18n().removeDie}
            title={i18n().removeDie}
          />
        </Show>
        <RollTotal result={result()} modifier={totalBonus()} label={i18n().result} statusLabel={statusLabel()} />
      </section>
      <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={changeMode} />
      <Show when={maxAdvantage() > 1 && mode() !== 'normal'}>
        <Input
          label={i18n().additionalDice}
          type="number"
          inputmode="numeric"
          min="1"
          max={maxAdvantage()}
          value={additionalDice()}
          onInput={changeAdditionalDice}
        />
      </Show>
      <Input
        label={i18n().situationalBonus}
        type="number"
        inputmode="numeric"
        value={situationalBonus()}
        onInput={changeSituationalBonus}
      />
      <Show when={allowsBonusDice()}>
        <RollDicePicker
          label={i18n().bonusDice}
          types={['D4', 'D6', 'D8', 'D10', 'D12']}
          onAdd={addBonusDie}
        />
      </Show>
      <Show when={allowsHelpDie()}>
        <RollDicePicker
          label={i18n().helpDie}
          types={['D4', 'D6', 'D8', 'D10', 'D12', 'D20']}
          onAdd={addHelpDie}
        />
      </Show>
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
