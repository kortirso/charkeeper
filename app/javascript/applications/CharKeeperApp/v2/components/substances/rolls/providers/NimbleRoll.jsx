import { createMemo, createSignal, For, onMount, Show, batch } from 'solid-js';

import { Button, Checkbox, Input } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const TRANSLATION = {
  en: {
    advantage: 'Advantage',
    bonus: 'Situational modifier',
    canCrit: 'Exploding critical dice',
    canMiss: 'A natural 1 misses',
    criticalBonus: 'Critical range bonus',
    disadvantage: 'Disadvantage',
    miss: 'Miss',
    mode: 'Roll mode',
    normal: 'Normal',
    primaryBonus: 'Primary die modifier',
    result: 'Result',
    roll: 'Roll attack'
  },
  ru: {
    advantage: 'Преимущество',
    bonus: 'Ситуативный модификатор',
    canCrit: 'Взрывные кубы при крите',
    canMiss: 'Натуральная 1 — промах',
    criticalBonus: 'Расширение диапазона крита',
    disadvantage: 'Помеха',
    miss: 'Промах',
    mode: 'Режим броска',
    normal: 'Обычный',
    primaryBonus: 'Модификатор основного куба',
    result: 'Результат',
    roll: 'Бросить атаку'
  },
  es: {
    advantage: 'Ventaja',
    bonus: 'Modificador situacional',
    canCrit: 'Dados críticos explosivos',
    canMiss: 'Un 1 natural falla',
    criticalBonus: 'Bonificador al rango crítico',
    disadvantage: 'Desventaja',
    miss: 'Fallo',
    mode: 'Modo de tirada',
    normal: 'Normal',
    primaryBonus: 'Modificador del dado principal',
    result: 'Resultado',
    roll: 'Tirar ataque'
  }
};

export const NimbleRoll = (props) => {
  const [mode, setMode] = createSignal(props.scenario.initialAdvantage ? 'advantage' : 'normal'); // eslint-disable-line solid/reactivity
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [canCrit, setCanCrit] = createSignal(Boolean(props.scenario.critable)); // eslint-disable-line solid/reactivity
  const [canMiss, setCanMiss] = createSignal(props.scenario.canMiss !== false); // eslint-disable-line solid/reactivity
  const [criticalBonus, setCriticalBonus] = createSignal(0);
  const [primaryBonus, setPrimaryBonus] = createSignal(0);
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const modes = createMemo(() => [
    { value: 'disadvantage', label: i18n().disadvantage },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().advantage }
  ]);

  const resultDice = createMemo(() => {
    if (!result()) return [];
    return result().primary_rolls ? ['primary_rolls', 'crit_rolls', 'vicious_rolls', 'secondary_rolls'].flatMap((key) => result()[key] || []) : result().rolls || [];
  });

  const changeMode = (value) => batch(() => {
    setMode(value);
    setResult(undefined);
  });

  const changeSituationalBonus = (value) => batch(() => {
    setSituationalBonus(Number(value));
    setResult(undefined);
  });

  const changeCriticalBonus = (value) => batch(() => {
    setCriticalBonus(Math.max(Number(value), 0));
    setResult(undefined);
  });

  const changePrimaryBonus = (value) => batch(() => {
    setPrimaryBonus(Number(value));
    setResult(undefined);
  });

  const changeCanCrit = (value) => batch(() => {
    setCanCrit(value);
    setResult(undefined);
  });

  const changeCanMiss = (value) => batch(() => {
    setCanMiss(value);
    setResult(undefined);
  });

  const performRoll = async () => {
    setPending(true);
    const bonus = Number(props.scenario.bonus || 0) + situationalBonus();
    const options = [`--crit ${canCrit()}`, `--miss ${canMiss()}`, `--vicious ${Boolean(props.scenario.vicious)}`];
    if (mode() === 'advantage') options.push('--adv 1');
    if (mode() === 'disadvantage') options.push('--dis 1');
    if (bonus > 0) options.push(`--bonus ${bonus}`);
    if (bonus < 0) options.push(`--penalty ${Math.abs(bonus)}`);
    if (props.scenario.secondaryDamage) options.push(`--damage ${props.scenario.secondaryDamage}`);
    if (criticalBonus() > 0) options.push(`--critbonus ${criticalBonus()}`);
    if (primaryBonus() !== 0) options.push(`--primarybonus ${primaryBonus()}`);
    const response = await createCharacterRollRequest(
      appState.accessToken,
      props.character.id,
      `/nimbleAttack ${props.scenario.dice} ${options.join(' ')}`
    );
    const rollResult = response.result?.[0]?.result;
    if (rollResult) setResult(rollResult);
    setPending(false);
    return rollResult;
  };

  const dieType = () => `D${String(props.scenario.dice).split('d')[1] || 6}`;

  onMount(() => props.onReady?.(performRoll));

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show when={resultDice().length > 0} fallback={<RollDie type={dieType()} disabled />}>
          <For each={resultDice()}>{(value) => <RollDie type={dieType()} value={value} disabled />}</For>
        </Show>
        <RollTotal
          result={result()}
          modifier={Number(props.scenario.bonus || 0) + situationalBonus()}
          label={i18n().result}
          statusLabel={result()?.status === 'miss' ? i18n().miss : null}
        />
      </section>
      <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={changeMode} />
      <Input label={i18n().bonus} type="number" value={situationalBonus()} onInput={changeSituationalBonus} />
      <Input
        label={i18n().criticalBonus}
        type="number"
        inputmode="numeric"
        min="0"
        value={criticalBonus()}
        onInput={changeCriticalBonus}
      />
      <Input
        label={i18n().primaryBonus}
        type="number"
        inputmode="numeric"
        value={primaryBonus()}
        onInput={changePrimaryBonus}
      />
      <Checkbox checked={canCrit()} label={i18n().canCrit} onChange={changeCanCrit} />
      <Checkbox checked={canMiss()} label={i18n().canMiss} onChange={changeCanMiss} />
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
