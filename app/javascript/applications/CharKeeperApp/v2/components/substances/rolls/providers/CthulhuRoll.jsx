import { createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { buildCthulhuCommand } from '../commands';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    bonus: 'Bonus dice',
    bonusDice: 'Bonus dice count',
    critical: 'Critical success',
    extremeSuccess: 'Extreme success',
    failure: 'Failure',
    fumble: 'Fumble',
    hardSuccess: 'Hard success',
    mode: 'Roll mode',
    normal: 'Normal',
    penalty: 'Penalty dice',
    penaltyDice: 'Penalty dice count',
    regularSuccess: 'Success',
    result: 'Result',
    reroll: 'Reroll this die',
    roll: 'Roll',
    target: 'Target value'
  },
  ru: {
    bonus: 'Бонусные кубы',
    bonusDice: 'Количество бонусных кубов',
    critical: 'Критический успех',
    extremeSuccess: 'Экстремальный успех',
    failure: 'Провал',
    fumble: 'Критический провал',
    hardSuccess: 'Трудный успех',
    mode: 'Режим броска',
    normal: 'Обычный',
    penalty: 'Штрафные кубы',
    penaltyDice: 'Количество штрафных кубов',
    regularSuccess: 'Успех',
    result: 'Результат',
    reroll: 'Перебросить этот куб',
    roll: 'Бросить',
    target: 'Целевое значение'
  },
  es: {
    bonus: 'Dados de bonificación',
    bonusDice: 'Cantidad de dados de bonificación',
    critical: 'Éxito crítico',
    extremeSuccess: 'Éxito extremo',
    failure: 'Fallo',
    fumble: 'Pifia',
    hardSuccess: 'Éxito difícil',
    mode: 'Modo de tirada',
    normal: 'Normal',
    penalty: 'Dados de penalización',
    penaltyDice: 'Cantidad de dados de penalización',
    regularSuccess: 'Éxito',
    result: 'Resultado',
    reroll: 'Volver a tirar este dado',
    roll: 'Tirar',
    target: 'Valor objetivo'
  }
};

const percentileValue = (tens, units) => {
  const tensValue = tens === 10 ? 0 : tens;
  const unitsValue = units === 10 ? 0 : units;
  return tensValue === 0 && unitsValue === 0 ? 100 : (tensValue * 10) + unitsValue;
};

export const CthulhuRoll = (props) => {
  const [mode, setMode] = createSignal('normal');
  const [additionalDice, setAdditionalDice] = createSignal(1);
  const [targetValue, setTargetValue] = createSignal(props.scenario.dc ?? ''); // eslint-disable-line solid/reactivity
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const modes = createMemo(() => [
    { value: 'disadvantage', label: i18n().penalty },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().bonus }
  ]);

  const rollCount = () => mode() === 'normal' ? 0 : additionalDice();
  const target = () => props.scenario.allowTargetInput ? Number(targetValue()) || undefined : props.scenario.dc;

  const statusLabel = () => {
    const key = {
      crit: 'critical',
      extreme_success: 'extremeSuccess',
      hard_success: 'hardSuccess',
      regular_success: 'regularSuccess'
    }[result()?.status] || result()?.status;
    return key ? i18n()[key] : null;
  };

  const resetResult = () => setResult(undefined);

  const changeMode = (value) => {
    setMode(value);
    resetResult();
  };

  const changeAdditionalDice = (value) => {
    setAdditionalDice(Math.min(Math.max(Number(value) || 1, 1), 2));
    resetResult();
  };

  const changeTargetValue = (value) => {
    setTargetValue(value);
    resetResult();
  };

  const status = (total) => {
    const dc = Number(target());
    if (!dc) return null;
    if ((dc < 50 && total >= 96) || (dc >= 50 && total === 100)) return 'fumble';
    if (total === 1) return 'critical';
    if (total <= dc / 5) return 'extremeSuccess';
    if (total <= dc / 2) return 'hardSuccess';
    if (total <= dc) return 'regularSuccess';
    return 'failure';
  };

  const calculateResult = (rolls) => {
    const units = rolls[1][1];
    const totals = [rolls[0], ...rolls.slice(2)].map((roll) => percentileValue(roll[1], units));
    const total = mode() === 'advantage' ? Math.min(...totals) : mode() === 'disadvantage' ? Math.max(...totals) : totals[0];
    return { ...result(), rolls, total, status: status(total) };
  };

  const performRoll = async () => {
    setPending(true);
    const command = buildCthulhuCommand({
      baseCommand: props.scenario.command,
      dc: target(),
      mode: mode(),
      count: rollCount()
    });
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    const rollResult = response.result?.[0]?.result;
    if (rollResult) setResult(rollResult);
    setPending(false);
  };

  const rerollDie = async (index) => {
    setPending(true);
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, '/roll d10');
    const reroll = response.result?.[0]?.result?.rolls?.[0];
    if (reroll) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll : roll);
      setResult(calculateResult(rolls));
    }
    setPending(false);
  };

  onMount(() => props.onReady?.(performRoll));

  const tensLabel = (value) => value === 10 ? '00' : `${value}0`;
  const unitsLabel = (value) => value === 10 ? 0 : value;

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show
          when={result()}
          fallback={
            <>
              <For each={Array.from({ length: rollCount() + 1 })}>
                {(_, index) =>
                  <RollDie disabled type="D10" value={index() === 0 ? '×10' : mode() === 'advantage' ? 'BON' : 'PEN'} />
                }
              </For>
              <RollDie disabled type="D10" value="×1" />
            </>
          }
        >
          <RollDie
            type="D10"
            value={tensLabel(result().rolls[0][1])}
            discarded={percentileValue(result().rolls[0][1], result().rolls[1][1]) !== result().total}
            disabled={pending()}
            onReroll={() => rerollDie(0)}
            ariaLabel={i18n().reroll}
            title={i18n().reroll}
          />
          <For each={result().rolls.slice(2)}>
            {(roll, index) =>
              <RollDie
                type="D10"
                value={tensLabel(roll[1])}
                discarded={percentileValue(roll[1], result().rolls[1][1]) !== result().total}
                disabled={pending()}
                onReroll={() => rerollDie(index() + 2)}
                ariaLabel={i18n().reroll}
                title={i18n().reroll}
              />
            }
          </For>
          <RollDie
            type="D10"
            value={unitsLabel(result().rolls[1][1])}
            disabled={pending()}
            onReroll={() => rerollDie(1)}
            ariaLabel={i18n().reroll}
            title={i18n().reroll}
          />
        </Show>
        <RollTotal result={result()} modifier={0} label={i18n().result} statusLabel={statusLabel()} />
      </section>
      <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={changeMode} />
      <Show when={mode() !== 'normal'}>
        <Input
          label={mode() === 'advantage' ? i18n().bonusDice : i18n().penaltyDice}
          type="number"
          inputmode="numeric"
          min="1"
          max="2"
          value={additionalDice()}
          onInput={changeAdditionalDice}
        />
      </Show>
      <Show when={props.scenario.allowTargetInput}>
        <Input
          label={i18n().target}
          type="number"
          inputmode="numeric"
          min="1"
          max="100"
          value={targetValue()}
          onInput={changeTargetValue}
        />
      </Show>
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
