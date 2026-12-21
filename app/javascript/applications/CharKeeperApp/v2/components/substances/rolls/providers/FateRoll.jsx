import { createMemo, createSignal, For } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { buildD20Command } from '../commands';
import { RollDie } from '../RollDie';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    result: 'Result',
    roll: 'Roll',
    situationalBonus: 'Situational modifier'
  },
  ru: {
    result: 'Результат',
    roll: 'Бросить',
    situationalBonus: 'Ситуативный модификатор'
  },
  es: {
    result: 'Resultado',
    roll: 'Tirar',
    situationalBonus: 'Modificador situacional'
  }
};

const face = (value) => value > 0 ? '+' : value < 0 ? '−' : '·';

export const FateRoll = (props) => {
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const totalBonus = () => Number(props.scenario.bonus || 0) + Number(situationalBonus() || 0);

  const changeSituationalBonus = (value) => {
    setSituationalBonus(Number(value));
    setResult(undefined);
  };

  const performRoll = async () => {
    setPending(true);
    const command = buildD20Command({ baseCommand: props.scenario.command, bonus: totalBonus(), mode: 'normal', count: 0 });
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    if (response.result?.[0]?.result) setResult(response.result[0].result);
    setPending(false);
  };

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <For each={result()?.rolls || [null, null, null, null]}>
          {(roll) =>
            <RollDie disabled type="D6" value={roll === null ? 'F' : face(roll)} />
          }
        </For>
        <RollTotal result={result()} modifier={totalBonus()} label={i18n().result} />
      </section>
      <Input label={i18n().situationalBonus} type="number" inputmode="numeric" value={situationalBonus()} onInput={changeSituationalBonus} />
      <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
    </div>
  );
};
