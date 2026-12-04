import { createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { buildD20Command } from '../commands';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    additionalDice: 'Additional d20s',
    advantage: 'Advantage',
    criticalFailure: 'Critical failure',
    criticalSuccess: 'Critical success',
    disadvantage: 'Disadvantage',
    mode: 'Roll mode',
    normal: 'Normal',
    result: 'Result',
    reroll: 'Reroll this die',
    roll: 'Roll',
    situationalBonus: 'Situational modifier'
  },
  ru: {
    additionalDice: 'Дополнительные d20',
    advantage: 'Преимущество',
    criticalFailure: 'Критический провал',
    criticalSuccess: 'Критический успех',
    disadvantage: 'Помеха',
    mode: 'Режим броска',
    normal: 'Обычный',
    result: 'Результат',
    reroll: 'Перебросить этот куб',
    roll: 'Бросить',
    situationalBonus: 'Ситуативный модификатор'
  },
  es: {
    additionalDice: 'D20 adicionales',
    advantage: 'Ventaja',
    criticalFailure: 'Fallo crítico',
    criticalSuccess: 'Éxito crítico',
    disadvantage: 'Desventaja',
    mode: 'Modo de tirada',
    normal: 'Normal',
    result: 'Resultado',
    reroll: 'Volver a tirar este dado',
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
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const maxAdvantage = () => Number(props.scenario.maxAdvantage || 1);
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

  const changeMode = (value) => {
    setMode(value);
    resetResult();
  };

  const changeAdditionalDice = (value) => {
    const nextValue = Math.min(Math.max(Number(value) || 1, 1), maxAdvantage());
    setAdditionalDice(nextValue);
    resetResult();
  };

  const calculateResult = (rolls) => {
    const values = rolls.map((roll) => roll[1]);
    const finalRoll = mode() === 'advantage' ? Math.max(...values) : mode() === 'disadvantage' ? Math.min(...values) : values[0];
    return {
      ...result(),
      rolls,
      final_roll: finalRoll,
      total: finalRoll + totalBonus(),
      status: finalRoll === 20 ? 'crit_success' : finalRoll === 1 ? 'crit_failure' : null
    };
  };

  const requestRoll = async (command) => {
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    return response.result?.[0]?.result;
  };

  const performRoll = async () => {
    setPending(true);
    const rollResult = await requestRoll(buildD20Command({
      baseCommand: props.scenario.command,
      bonus: totalBonus(),
      mode: mode(),
      count: rollCount()
    }));
    if (rollResult) setResult(rollResult);
    setPending(false);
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
                type={roll[0]}
                value={roll[1]}
                discarded={roll[1] !== result().final_roll}
                disabled={pending()}
                onReroll={() => rerollDie(index())}
                ariaLabel={i18n().reroll}
                title={i18n().reroll}
              />
            }
          </For>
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
        onInput={(value) => { setSituationalBonus(Number(value)); resetResult(); }}
      />
      <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
    </div>
  );
};
