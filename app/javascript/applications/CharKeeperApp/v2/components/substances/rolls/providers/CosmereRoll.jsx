import { createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { PlotDieSymbol } from '../../../../assets';
import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest, createCharacterRollsRequest } from '../api';
import { buildD20Command } from '../commands';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    advantage: 'Advantage',
    blank: 'Blank',
    complication: 'Complication',
    criticalFailure: 'Complication',
    criticalSuccess: 'Opportunity',
    disadvantage: 'Disadvantage',
    mode: 'Roll mode',
    normal: 'Normal',
    opportunity: 'Opportunity',
    plotDie: 'Plot die',
    raisedStakes: 'Raised stakes',
    result: 'Result',
    reroll: 'Reroll this die',
    roll: 'Roll',
    situationalBonus: 'Situational modifier',
    stakes: 'Stakes'
  },
  ru: {
    advantage: 'Преимущество',
    blank: 'Пусто',
    complication: 'Осложнение',
    criticalFailure: 'Осложнение',
    criticalSuccess: 'Возможность',
    disadvantage: 'Помеха',
    mode: 'Режим броска',
    normal: 'Обычный',
    opportunity: 'Возможность',
    plotDie: 'Куб сюжета',
    raisedStakes: 'Ставки повышены',
    result: 'Результат',
    reroll: 'Перебросить этот куб',
    roll: 'Бросить',
    situationalBonus: 'Ситуативный модификатор',
    stakes: 'Ставки'
  },
  es: {
    advantage: 'Ventaja',
    blank: 'Vacío',
    complication: 'Complicación',
    criticalFailure: 'Complicación',
    criticalSuccess: 'Oportunidad',
    disadvantage: 'Desventaja',
    mode: 'Modo de tirada',
    normal: 'Normal',
    opportunity: 'Oportunidad',
    plotDie: 'Dado de trama',
    raisedStakes: 'Aumentar las apuestas',
    result: 'Resultado',
    reroll: 'Volver a tirar este dado',
    roll: 'Tirar',
    situationalBonus: 'Modificador situacional',
    stakes: 'Apuestas'
  }
};

const plotBonus = (value) => value === 'light_complication' ? 2 : value === 'heavy_complication' ? 4 : 0;

export const CosmereRoll = (props) => {
  const [mode, setMode] = createSignal('normal');
  const [stakes, setStakes] = createSignal('normal');
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [result, setResult] = createSignal(undefined);
  const [plotResult, setPlotResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const modes = createMemo(() => [
    { value: 'disadvantage', label: i18n().disadvantage },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().advantage }
  ]);

  const stakesModes = createMemo(() => [
    { value: 'normal', label: i18n().normal },
    { value: 'raised', label: i18n().raisedStakes }
  ]);

  const totalBonus = () => Number(props.scenario.bonus || 0) + Number(situationalBonus() || 0);
  const currentPlotBonus = () => plotBonus(plotResult());

  const statusLabel = () => {
    const labels = [];
    if (result()?.final_roll === 20) labels.push(i18n().criticalSuccess);
    if (result()?.final_roll === 1) labels.push(i18n().criticalFailure);
    if (plotResult() === 'opportunity') labels.push(i18n().opportunity);
    if (plotResult()?.includes('complication')) labels.push(i18n().complication);

    return labels.join(' · ') || null;
  };

  const plotValue = () => {
    if (plotResult() === 'light_complication' || plotResult() === 'heavy_complication') return <PlotDieSymbol type="complication" />;
    if (plotResult() === 'opportunity') return <PlotDieSymbol type="opportunity" />;
    return plotResult() ? '—' : undefined;
  };

  const resetResult = () => {
    setResult(undefined);
    setPlotResult(undefined);
  };

  const changeMode = (value) => {
    setMode(value);
    resetResult();
  };

  const changeStakes = (value) => {
    setStakes(value);
    resetResult();
  };

  const changeSituationalBonus = (value) => {
    setSituationalBonus(Number(value));
    resetResult();
  };

  const calculateResult = (rolls, plot = plotResult()) => {
    const values = rolls.map((roll) => roll[1]);
    const finalRoll = mode() === 'advantage' ? Math.max(...values) : mode() === 'disadvantage' ? Math.min(...values) : values[0];
    return {
      ...result(),
      rolls,
      final_roll: finalRoll,
      total: finalRoll + totalBonus() + plotBonus(plot),
      status: finalRoll === 20 ? 'crit_success' : finalRoll === 1 ? 'crit_failure' : null
    };
  };

  const performRoll = async () => {
    setPending(true);
    const command = buildD20Command({ baseCommand: props.scenario.command, bonus: totalBonus(), mode: mode(), count: 1 });
    const commands = stakes() === 'raised' ? [command, '/plotRoll 1'] : [command];
    const response = await createCharacterRollsRequest(appState.accessToken, props.character.id, commands);
    const d20Result = response.result?.[0]?.result;
    const plot = response.result?.[1]?.result?.rolls?.[0];
    if (d20Result) {
      setPlotResult(plot);
      setResult({ ...d20Result, total: d20Result.total + plotBonus(plot) });
    }
    setPending(false);
  };

  const rerollD20 = async (index) => {
    setPending(true);
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, '/roll d20');
    const reroll = response.result?.[0]?.result?.rolls?.[0];
    if (reroll) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll : roll);
      setResult(calculateResult(rolls));
    }
    setPending(false);
  };

  const rerollPlot = async () => {
    setPending(true);
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, '/plotRoll 1');
    const plot = response.result?.[0]?.result?.rolls?.[0];
    if (plot) {
      setPlotResult(plot);
      setResult(calculateResult(result().rolls, plot));
    }
    setPending(false);
  };

  onMount(() => props.onReady?.(performRoll));

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show
          when={result()}
          fallback={
            <For each={mode() === 'normal' ? ['D20'] : ['D20', 'D20']}>
              {(_, index) =>
                <RollDie disabled type="D20" mode={index() > 0 ? (mode() === 'advantage' ? 'adv' : 'dis') : null} />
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
                onReroll={() => rerollD20(index())}
                ariaLabel={i18n().reroll}
                title={i18n().reroll}
              />
            }
          </For>
        </Show>
        <Show when={stakes() === 'raised'}>
          <RollDie
            type="D6"
            value={plotValue()}
            disabled={pending() || !plotResult()}
            onReroll={plotResult() ? rerollPlot : undefined}
            ariaLabel={plotResult() ? i18n().reroll : i18n().plotDie}
            title={plotResult() ? i18n().reroll : i18n().plotDie}
          />
        </Show>
        <RollTotal result={result()} modifier={totalBonus() + currentPlotBonus()} label={i18n().result} statusLabel={statusLabel()} />
      </section>
      <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={changeMode} />
      <RollModeControl label={i18n().stakes} options={stakesModes()} value={stakes()} onChange={changeStakes} />
      <Input
        label={i18n().situationalBonus}
        type="number"
        inputmode="numeric"
        value={situationalBonus()}
        onInput={changeSituationalBonus}
      />
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
