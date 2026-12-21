import { createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { Button, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';

const TRANSLATION = {
  en: { bonus: 'Bonus dice', complications: 'Complications', mode: 'Roll mode', normal: 'Normal', penalty: 'Penalty die', roll: 'Roll attack', successes: 'Successes', target: 'Target number' },
  ru: { bonus: 'Бонусные кубы', complications: 'Осложнения', mode: 'Режим броска', normal: 'Обычный', penalty: 'Штрафной куб', roll: 'Бросить атаку', successes: 'Успехи', target: 'Целевое значение' },
  es: { bonus: 'Dados de bonificación', complications: 'Complicaciones', mode: 'Modo de tirada', normal: 'Normal', penalty: 'Dado de penalización', roll: 'Tirar ataque', successes: 'Éxitos', target: 'Número objetivo' }
};

export const FalloutRoll = (props) => {
  const [mode, setMode] = createSignal('normal');
  const [bonusDice, setBonusDice] = createSignal(1);
  const [target, setTarget] = createSignal(props.scenario.target || 0); // eslint-disable-line solid/reactivity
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
  const diceCount = () => mode() === 'disadvantage' ? 1 : 2 + (mode() === 'advantage' ? bonusDice() : 0);

  const changeMode = (value) => {
    setMode(value);
    setResult(undefined);
  };

  const changeTarget = (value) => {
    setTarget(Number(value));
    setResult(undefined);
  };

  const performRoll = async () => {
    setPending(true);
    const option = mode() === 'advantage' ? `--bonus ${bonusDice()}` : mode() === 'disadvantage' ? '--penalty 1' : null;
    const command = [props.scenario.command, `--expertise ${props.scenario.expertise}`, `--target ${target()}`, option].filter(Boolean).join(' ');
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    if (response.result?.[0]?.result) setResult(response.result[0].result);
    setPending(false);
  };

  const rollValue = (roll) => roll?.total ?? roll?.[1] ?? roll;

  onMount(() => props.onReady?.(performRoll));

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <For each={result()?.rolls || Array.from({ length: diceCount() })}>
          {(roll) => <RollDie type="D20" value={result() ? rollValue(roll) : undefined} disabled />}
        </For>
        <Show when={result()}>
          <div class="fallout-roll-result">
            <strong>{i18n().successes}: {result().successes}</strong>
            <span>{i18n().complications}: {result().complications}</span>
          </div>
        </Show>
      </section>
      <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={changeMode} />
      <Show when={mode() === 'advantage'}>
        <Input label={i18n().bonus} type="number" min="1" max="3" value={bonusDice()} onInput={(value) => setBonusDice(Math.min(Math.max(Number(value) || 1, 1), 3))} />
      </Show>
      <Input label={i18n().target} type="number" min="1" max="20" value={target()} onInput={changeTarget} />
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
