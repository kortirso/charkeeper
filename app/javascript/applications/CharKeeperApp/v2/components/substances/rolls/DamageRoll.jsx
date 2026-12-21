import { createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { Button, Input } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';

import { createCharacterRollRequest } from './api';
import { buildCustomRollCommand } from './commands';
import { RollDicePicker } from './RollDicePicker';
import { RollDie } from './RollDie';
import { RollModeControl } from './RollModeControl';
import { RollTotal } from './RollTotal';

const TRANSLATION = {
  en: {
    burst: 'Additional burst targets',
    critical: 'Critical damage',
    criticalMethod: 'Pathfinder critical damage',
    damage: 'Damage',
    doubleDice: 'Roll twice as many dice',
    doubleResult: 'Double the result',
    extraDice: 'Additional damage dice',
    modifier: 'Situational damage modifier',
    reroll: 'Reroll this die',
    result: 'Damage result',
    roll: 'Roll damage'
  },
  ru: {
    burst: 'Дополнительные цели от очереди',
    critical: 'Критический урон',
    criticalMethod: 'Критический урон Pathfinder',
    damage: 'Урон',
    doubleDice: 'Бросить вдвое больше кубов',
    doubleResult: 'Умножить результат на два',
    extraDice: 'Дополнительные кубы урона',
    modifier: 'Ситуативный модификатор урона',
    reroll: 'Перебросить этот куб',
    result: 'Результат урона',
    roll: 'Бросить урон'
  },
  es: {
    burst: 'Objetivos adicionales por ráfaga',
    critical: 'Daño crítico',
    criticalMethod: 'Daño crítico de Pathfinder',
    damage: 'Daño',
    doubleDice: 'Tirar el doble de dados',
    doubleResult: 'Duplicar el resultado',
    extraDice: 'Dados de daño adicionales',
    modifier: 'Modificador de daño situacional',
    reroll: 'Volver a tirar este dado',
    result: 'Resultado de daño',
    roll: 'Tirar daño'
  }
};

const parseFormula = (formula) => {
  const parts = String(formula ?? '').replaceAll(' ', '').match(/[+-]?[^+-]+/g) || [];
  const dice = [];
  let modifier = 0;

  parts.forEach((part) => {
    const match = part.match(/^([+-]?)(\d*)d(\d+)$/i);
    if (!match) {
      modifier += Number(part) || 0;
      return;
    }

    const count = Number(match[2] || 1);
    if (match[1] === '-') {
      modifier -= count * Number(match[3]);
      return;
    }
    for (let index = 0; index < count; index += 1) dice.push(`D${match[3]}`);
  });

  return { dice, modifier };
};

export const DamageRoll = (props) => {
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [extraDice, setExtraDice] = createSignal([]);
  const [criticalMethod, setCriticalMethod] = createSignal('double-result');
  const [result, setResult] = createSignal(undefined);
  const [criticalResult, setCriticalResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const provider = () => props.character.provider;
  const isPathfinder = () => provider() === 'pathfinder2';
  const hasCriticalDamage = () => ['daggerheart', 'dnd5', 'dnd2024', 'pathfinder2'].includes(provider());
  const showResolvedCritical = () => Boolean(criticalResult()) && !isPathfinder() && props.critical;
  const criticalMethods = createMemo(() => [
    { value: 'double-result', label: i18n().doubleResult },
    { value: 'double-dice', label: i18n().doubleDice }
  ]);
  const parsed = createMemo(() => parseFormula(props.scenario.formula));
  const falloutDice = () => Number(props.scenario.diceCount || 0);
  const baseDice = () => falloutDice() > 0
    ? Array.from({ length: Math.max(falloutDice() + situationalBonus(), 0) }, () => 'D6')
    : parsed().dice;
  const dice = () => [...baseDice(), ...extraDice()];
  const displayedResult = () => showResolvedCritical() ? criticalResult() : result();
  const displayedRolls = () => displayedResult()?.rolls;
  const displayedDice = () => displayedRolls()?.map((roll) => roll[0]) || dice();
  const displayedLabel = () => showResolvedCritical() ? i18n().critical : i18n().result;
  const modifier = () => falloutDice() > 0 ? 0 : parsed().modifier + Number(props.scenario.bonus || 0) + situationalBonus();
  const rollsTotal = (rolls, bonus = modifier()) => rolls.reduce((sum, roll) => sum + Number(roll[1] || 0), bonus);
  const dieMaximum = (die) => Number(String(die).match(/d(\d+)/i)?.[1] || 0);
  const shouldRollCriticalDice = () => ['dnd5', 'dnd2024'].includes(provider()) || (isPathfinder() && criticalMethod() === 'double-dice');

  const resetResults = () => {
    setResult(undefined);
    setCriticalResult(undefined);
  };

  const changeSituationalBonus = (value) => {
    setSituationalBonus(Number(value));
    resetResults();
  };

  const changeCriticalMethod = (value) => {
    setCriticalMethod(value);
    resetResults();
  };

  const applyDamageResults = (rollResult) => {
    const diceRolls = (rollResult.rolls || []).filter((roll) => String(roll[0]).toLowerCase().includes('d'));
    const normalRolls = diceRolls.slice(0, dice().length);
    const normalResult = { ...rollResult, rolls: normalRolls, total: rollsTotal(normalRolls) };
    setResult(normalResult);

    if (!hasCriticalDamage()) return normalResult;

    if (provider() === 'daggerheart') {
      setCriticalResult({
        rolls: normalRolls.map((roll, index) => [roll[0], `${roll[1]}+${dieMaximum(dice()[index])}`]),
        total: normalResult.total + dice().reduce((sum, die) => sum + dieMaximum(die), 0)
      });
    } else if (isPathfinder() && criticalMethod() === 'double-result') {
      setCriticalResult({
        rolls: normalRolls.map((roll) => [roll[0], `${roll[1]}×2`]),
        total: normalResult.total * 2
      });
    } else {
      const criticalRolls = diceRolls;
      const criticalBonus = isPathfinder() ? modifier() * 2 : modifier();
      setCriticalResult({ rolls: criticalRolls, total: rollsTotal(criticalRolls, criticalBonus) });
    }

    return normalResult;
  };

  const performRoll = async () => {
    setPending(true);
    const rollDice = shouldRollCriticalDice() ? [...dice(), ...dice()] : dice();
    const command = props.scenario.command
      ? props.scenario.command.replace(/--target \d+/, `--target ${Math.max(falloutDice() + situationalBonus(), 0)}`)
      : buildCustomRollCommand({ dice: rollDice, modifier: modifier() });
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    const rollResult = response.result?.[0]?.result;
    if (rollResult) {
      const nextResult = props.scenario.command ? rollResult : applyDamageResults(rollResult);
      if (props.scenario.command) setResult(nextResult);
      setPending(false);
      return nextResult;
    }
    setPending(false);
    return undefined;
  };

  const rerollDie = async (index) => {
    setPending(true);
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, `/roll ${result().rolls[index][0]}`);
    const reroll = response.result?.[0]?.result?.rolls?.[0];
    if (reroll) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll : roll);
      applyDamageResults({ ...result(), rolls: shouldRollCriticalDice() ? [...rolls, ...(criticalResult()?.rolls || []).slice(dice().length)] : rolls });
    }
    setPending(false);
  };

  const addDie = (type) => {
    setExtraDice((currentDice) => [...currentDice, type]);
    resetResults();
  };

  const removeExtraDie = (index) => {
    setExtraDice((currentDice) => currentDice.filter((_, dieIndex) => dieIndex !== index));
    resetResults();
  };

  const canReroll = () => !showResolvedCritical() && result()?.rolls;

  const handleDieClick = (index) => canReroll() ? rerollDie(index) : removeExtraDie(index - baseDice().length);

  onMount(() => props.onReady?.(performRoll));

  return (
    <section class="attack-roll-step">
      <h3>{i18n().damage}</h3>
      <div class="roll-composer">
        <section class="roll-tray">
          <For each={displayedDice()}>
            {(type, index) =>
              <RollDie
                type={type}
                value={displayedRolls()?.[index()]?.[1]}
                disabled={pending() || showResolvedCritical() || (!result()?.rolls && index() < baseDice().length)}
                onReroll={canReroll() || index() >= baseDice().length ? () => handleDieClick(index()) : undefined}
                ariaLabel={i18n().reroll}
                title={i18n().reroll}
              />
            }
          </For>
          <Show when={!props.scenario.command || result()?.total !== undefined}>
            <RollTotal result={displayedResult()} modifier={modifier()} label={displayedLabel()} />
          </Show>
          <Show when={isPathfinder() && criticalResult()}>
            <div class="damage-critical-inline" aria-live="polite">
              <small>{i18n().critical}</small>
              <strong>{criticalResult().total}</strong>
            </div>
          </Show>
        </section>
        <Show when={result()?.damage !== undefined}>
          <div class="fallout-damage-result">
            <strong>{i18n().result}: {result().damage}</strong>
            <Show when={result().burst !== undefined}><span>{i18n().burst}: {result().burst}</span></Show>
          </div>
        </Show>
        <Input
          label={i18n().modifier}
          type="number"
          inputmode="numeric"
          value={situationalBonus()}
          onInput={changeSituationalBonus}
        />
        <Show when={isPathfinder()}>
          <RollModeControl
            label={i18n().criticalMethod}
            options={criticalMethods()}
            value={criticalMethod()}
            onChange={changeCriticalMethod}
          />
        </Show>
        <Show when={!props.scenario.command}>
          <RollDicePicker label={i18n().extraDice} onAdd={addDie} />
        </Show>
        <Show when={!props.embedded}>
          <Button class="roll-submit" disabled={pending() || (dice().length === 0 && modifier() === 0)} onClick={performRoll}>{i18n().roll}</Button>
        </Show>
      </div>
    </section>
  );
};
