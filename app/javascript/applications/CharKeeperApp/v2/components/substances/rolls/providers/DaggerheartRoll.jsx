import { createMemo, createSignal, For, onMount, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Input, Select } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize, readFromCache, writeToCache } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { buildDaggerheartCommand } from '../commands';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const DICE_CACHE_KEY = 'DhDicesSettings';
const DICE_ORDER = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
const DICE_OPTIONS = Object.fromEntries(DICE_ORDER.map((die) => [die, die.toUpperCase()]));

const TRANSLATION = {
  en: {
    additionalSettings: 'Dice settings',
    advantage: 'Advantage',
    advantageDice: 'Advantage die',
    criticalSuccess: 'Critical success',
    disadvantage: 'Disadvantage',
    disadvantageDice: 'Disadvantage die',
    fear: 'Fear',
    fearDie: 'Fear die',
    hope: 'Hope',
    hopeDie: 'Hope die',
    mode: 'Roll mode',
    normal: 'Normal',
    result: 'Result',
    reroll: 'Reroll this die',
    roll: 'Roll',
    situationalBonus: 'Situational modifier'
  },
  ru: {
    additionalSettings: 'Настройки кубов',
    advantage: 'Преимущество',
    advantageDice: 'Куб преимущества',
    criticalSuccess: 'Критический успех',
    disadvantage: 'Помеха',
    disadvantageDice: 'Куб помехи',
    fear: 'Страх',
    fearDie: 'Куб Страха',
    hope: 'Надежда',
    hopeDie: 'Куб Надежды',
    mode: 'Режим броска',
    normal: 'Обычный',
    result: 'Результат',
    reroll: 'Перебросить этот куб',
    roll: 'Бросить',
    situationalBonus: 'Ситуативный модификатор'
  },
  es: {
    additionalSettings: 'Configuración de dados',
    advantage: 'Ventaja',
    advantageDice: 'Dado de ventaja',
    criticalSuccess: 'Éxito crítico',
    disadvantage: 'Desventaja',
    disadvantageDice: 'Dado de desventaja',
    fear: 'Miedo',
    fearDie: 'Dado de Miedo',
    hope: 'Esperanza',
    hopeDie: 'Dado de Esperanza',
    mode: 'Modo de tirada',
    normal: 'Normal',
    result: 'Resultado',
    reroll: 'Volver a tirar este dado',
    roll: 'Tirar',
    situationalBonus: 'Modificador situacional'
  }
};

const normalizeDice = (value, fallback) => {
  const normalized = String(value || '').toLowerCase();
  return DICE_ORDER.includes(normalized) ? normalized : fallback;
};

export const DaggerheartRoll = (props) => {
  const [mode, setMode] = createSignal('normal');
  const [situationalBonus, setSituationalBonus] = createSignal(0);
  const [showSettings, setShowSettings] = createSignal(false);
  const [result, setResult] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [dice, setDice] = createStore({
    hopeDice: 'd12',
    fearDice: 'd12',
    advantageDice: normalizeDice(props.character.advantage_dice, 'd6'), // eslint-disable-line solid/reactivity
    disadvantageDice: normalizeDice(props.character.disadvantage_dice, 'd6') // eslint-disable-line solid/reactivity
  });

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const modes = createMemo(() => [
    { value: 'disadvantage', label: i18n().disadvantage },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().advantage }
  ]);
  const totalBonus = () => Number(props.scenario.bonus || 0) + Number(situationalBonus() || 0);
  const extraDie = () => mode() === 'disadvantage' ? dice.disadvantageDice : dice.advantageDice;
  const statusLabel = () => {
    if (result()?.status === 'crit_success') return i18n().criticalSuccess;
    if (result()?.status === 'with_hope') return i18n().hope;
    if (result()?.status === 'with_fear') return i18n().fear;
    return null;
  };

  onMount(async () => {
    const cachedValue = await readFromCache(DICE_CACHE_KEY);
    if (!cachedValue) return;
    try {
      const cachedDice = JSON.parse(cachedValue);
      setDice({
        hopeDice: normalizeDice(cachedDice.hopeDice, 'd12'),
        fearDice: normalizeDice(cachedDice.fearDice, 'd12'),
        advantageDice: normalizeDice(cachedDice.advantageDice, dice.advantageDice),
        disadvantageDice: normalizeDice(cachedDice.disadvantageDice, dice.disadvantageDice)
      });
    } catch { writeToCache(DICE_CACHE_KEY, null); }
  });

  const updateDie = (key, value) => {
    setDice(key, value);
    writeToCache(DICE_CACHE_KEY, JSON.stringify({ ...dice, [key]: value }));
    setResult(undefined);
  };
  const cycleDie = (key) => updateDie(key, DICE_ORDER[(DICE_ORDER.indexOf(dice[key]) + 1) % DICE_ORDER.length]);
  const changeMode = (value) => {
    setMode(value);
    setResult(undefined);
  };

  const requestRoll = async (command) => {
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    return response.result?.[0]?.result;
  };

  const calculateResult = (rolls) => {
    const extraTotal = rolls[2]?.[1] || 0;
    const total = rolls[0][1] + rolls[1][1] + totalBonus() + (mode() === 'disadvantage' ? -extraTotal : extraTotal);
    const status = rolls[0][1] === rolls[1][1] ? 'crit_success' : rolls[0][1] > rolls[1][1] ? 'with_hope' : 'with_fear';
    return { ...result(), rolls, total, status };
  };

  const performRoll = async () => {
    setPending(true);
    const command = buildDaggerheartCommand({ baseCommand: props.scenario.command, bonus: totalBonus(), dice, mode: mode() });
    const rollResult = await requestRoll(command);
    if (rollResult) setResult(rollResult);
    setPending(false);
  };
  const rerollDie = async (index) => {
    setPending(true);
    const reroll = await requestRoll(`/roll ${result().rolls[index][0]}`);
    if (reroll?.rolls?.[0]) {
      const rolls = result().rolls.map((roll, rollIndex) => rollIndex === index ? reroll.rolls[0] : roll);
      setResult(calculateResult(rolls));
    }
    setPending(false);
  };

  const previewDice = () => [dice.hopeDice, dice.fearDice, ...(mode() === 'normal' ? [] : [extraDie()])];

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show
          when={result()}
          fallback={
            <For each={previewDice()}>
              {(die, index) =>
                <RollDie
                  type={die}
                  mode={index() === 0 ? 'hope' : index() === 1 ? 'fear' : undefined}
                  label={index() === 0 ? i18n().hope : index() === 1 ? i18n().fear : mode() === 'advantage' ? i18n().advantage : i18n().disadvantage}
                  onReroll={index() < 2 ? () => cycleDie(index() === 0 ? 'hopeDice' : 'fearDice') : undefined}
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
                mode={index() === 0 ? 'hope' : index() === 1 ? 'fear' : undefined}
                label={index() === 0 ? i18n().hope : index() === 1 ? i18n().fear : mode() === 'advantage' ? i18n().advantage : i18n().disadvantage}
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
      <Input
        label={i18n().situationalBonus}
        type="number"
        inputmode="numeric"
        value={situationalBonus()}
        onInput={(value) => { setSituationalBonus(Number(value)); setResult(undefined); }}
      />
      <button
        type="button"
        class="roll-settings-toggle"
        aria-expanded={showSettings()}
        onClick={() => setShowSettings(!showSettings())}
      >
        {i18n().additionalSettings}<span aria-hidden="true">{showSettings() ? '−' : '+'}</span>
      </button>
      <Show when={showSettings()}>
        <div class="roll-dice-settings">
          <Select label={i18n().hopeDie} options={DICE_OPTIONS} value={dice.hopeDice} onChange={(value) => updateDie('hopeDice', value)} />
          <Select label={i18n().fearDie} options={DICE_OPTIONS} value={dice.fearDice} onChange={(value) => updateDie('fearDice', value)} />
          <Select label={i18n().advantageDice} options={DICE_OPTIONS} value={dice.advantageDice} onChange={(value) => updateDie('advantageDice', value)} />
          <Select label={i18n().disadvantageDice} options={DICE_OPTIONS} value={dice.disadvantageDice} onChange={(value) => updateDie('disadvantageDice', value)} />
        </div>
      </Show>
      <Button class="roll-submit" disabled={pending()} onClick={performRoll}>{i18n().roll}</Button>
    </div>
  );
};
