import { createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createRollRequest } from '../api';
import { buildCustomRollCommand } from '../commands';
import { RollDicePicker } from '../RollDicePicker';
import { RollDie } from '../RollDie';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    addDice: 'Add dice',
    emptyDice: 'Add at least one die.',
    modifier: 'Modifier',
    removeDie: 'Remove this die',
    reroll: 'Reroll this die',
    result: 'Result',
    roll: 'Roll'
  },
  ru: {
    addDice: 'Добавить кубы',
    emptyDice: 'Добавьте хотя бы один куб.',
    modifier: 'Модификатор',
    removeDie: 'Убрать этот куб',
    reroll: 'Перебросить этот куб',
    result: 'Результат',
    roll: 'Бросить'
  },
  es: {
    addDice: 'Añadir dados',
    emptyDice: 'Añade al menos un dado.',
    modifier: 'Modificador',
    removeDie: 'Quitar este dado',
    reroll: 'Volver a tirar este dado',
    result: 'Resultado',
    roll: 'Tirar'
  }
};

export const CustomRoll = (props) => {
  const [dice, setDice] = createSignal([]);
  const [modifier, setModifier] = createSignal(0);
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const changeModifier = (value) => {
    setModifier(Number(value));
    setResult(undefined);
  };

  const addDie = (type) => {
    setDice((currentDice) => [...currentDice, type]);
    setResult(undefined);
  };

  const removeDie = (index) => {
    setDice((currentDice) => currentDice.filter((_, dieIndex) => dieIndex !== index));
  };

  const requestRoll = async (command) => {
    const response = await createRollRequest(appState.accessToken, props.character?.id, command);
    return response.result?.[0]?.result;
  };

  const performRoll = async () => {
    setPending(true);
    const rollResult = await requestRoll(buildCustomRollCommand({ dice: dice(), modifier: modifier() }));
    if (rollResult) {
      setResult({
        ...rollResult,
        rolls: rollResult.rolls.filter((roll) => String(roll[0]).toLowerCase().includes('d'))
      });
    }
    setPending(false);
  };

  const rerollDie = async (index) => {
    setPending(true);
    const reroll = await requestRoll(`/roll ${result().rolls[index][0]}`);
    if (reroll?.rolls?.[0]) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll.rolls[0] : roll);
      const total = rolls.reduce((sum, roll) => sum + roll[1], Number(modifier() || 0));
      setResult({ ...result(), rolls, total });
    }
    setPending(false);
  };

  const handleDieClick = (index) => result() ? rerollDie(index) : removeDie(index);

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show when={dice().length > 0} fallback={<p class="custom-roll-empty">{i18n().emptyDice}</p>}>
          <For each={dice()}>
            {(type, index) =>
              <RollDie
                type={type}
                value={result()?.rolls?.[index()]?.[1]}
                disabled={pending()}
                ariaLabel={result() ? i18n().reroll : i18n().removeDie}
                title={result() ? i18n().reroll : i18n().removeDie}
                onReroll={() => handleDieClick(index())}
              />
            }
          </For>
        </Show>
        <RollTotal result={result()} modifier={modifier()} label={i18n().result} />
      </section>
      <RollDicePicker label={i18n().addDice} onAdd={addDie} />
      <Input
        label={i18n().modifier}
        type="number"
        inputmode="numeric"
        value={modifier()}
        onInput={changeModifier}
      />
      <Button class="roll-submit" disabled={pending() || dice().length === 0} onClick={performRoll}>{i18n().roll}</Button>
    </div>
  );
};
