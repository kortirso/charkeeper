import { createMemo, createSignal, For, onMount, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Input, Select } from '../../../../components';
import { useAppLocale, useAppState } from '../../../../context';
import { localize, readFromCache, writeToCache } from '../../../../helpers';

import { createCharacterRollRequest } from '../api';
import { buildCustomRollCommand, buildDaggerheartCommand } from '../commands';
import { RollDicePicker } from '../RollDicePicker';
import { RollDie } from '../RollDie';
import { RollModeControl } from '../RollModeControl';
import { RollTotal } from '../RollTotal';

const DICE_CACHE_KEY = 'DhDicesSettings';
const DICE_ORDER = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'];
const DICE_OPTIONS = Object.fromEntries(DICE_ORDER.map((die) => [die, die.toUpperCase()]));

const TRANSLATION = {
  en: {
    addDice: 'Add dice',
    additionalDice: 'Additional dice',
    additionalSettings: 'Dice settings',
    advantage: 'Advantage',
    advantageDice: 'Advantage die',
    advantageMode: 'Advantage mode',
    criticalSuccess: 'Critical success',
    disadvantage: 'Disadvantage',
    disadvantageDice: 'Disadvantage die',
    emptyDice: 'Add at least one die.',
    fear: 'Fear',
    fearDie: 'Fear die',
    hope: 'Hope',
    hopeDie: 'Hope die',
    normal: 'Normal',
    removeDie: 'Remove this die',
    reroll: 'Reroll this die',
    result: 'Result',
    roll: 'Roll',
    rollType: 'Roll type',
    simple: 'Simple',
    situationalBonus: 'Situational modifier',
    special: 'Special'
  },
  ru: {
    addDice: 'Добавить кубы',
    additionalDice: 'Дополнительные кубы',
    additionalSettings: 'Настройки кубов',
    advantage: 'Преимущество',
    advantageDice: 'Куб преимущества',
    advantageMode: 'Режим преимущества',
    criticalSuccess: 'Критический успех',
    disadvantage: 'Помеха',
    disadvantageDice: 'Куб помехи',
    emptyDice: 'Добавьте хотя бы один куб.',
    fear: 'Страх',
    fearDie: 'Куб Страха',
    hope: 'Надежда',
    hopeDie: 'Куб Надежды',
    normal: 'Обычный',
    removeDie: 'Убрать этот куб',
    reroll: 'Перебросить этот куб',
    result: 'Результат',
    roll: 'Бросить',
    rollType: 'Тип броска',
    simple: 'Простой',
    situationalBonus: 'Ситуативный модификатор',
    special: 'Специальный'
  },
  es: {
    addDice: 'Añadir dados',
    additionalDice: 'Dados adicionales',
    additionalSettings: 'Configuración de dados',
    advantage: 'Ventaja',
    advantageDice: 'Dado de ventaja',
    advantageMode: 'Modo de ventaja',
    criticalSuccess: 'Éxito crítico',
    disadvantage: 'Desventaja',
    disadvantageDice: 'Dado de desventaja',
    emptyDice: 'Añade al menos un dado.',
    fear: 'Miedo',
    fearDie: 'Dado de Miedo',
    hope: 'Esperanza',
    hopeDie: 'Dado de Esperanza',
    normal: 'Normal',
    removeDie: 'Quitar este dado',
    reroll: 'Volver a tirar este dado',
    result: 'Resultado',
    roll: 'Tirar',
    rollType: 'Tipo de tirada',
    simple: 'Básica',
    situationalBonus: 'Modificador situacional',
    special: 'Especial'
  }
};

const normalizeDice = (value, fallback) => {
  const normalized = String(value || '').toLowerCase();
  return DICE_ORDER.includes(normalized) ? normalized : fallback;
};

export const DaggerheartRoll = (props) => {
  const [rollType, setRollType] = createSignal(props.scenario.initialType || 'special'); // eslint-disable-line solid/reactivity
  const [mode, setMode] = createSignal('normal');
  const [additionalDice, setAdditionalDice] = createSignal([]);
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

  const isSpecial = () => rollType() === 'special';
  const hasAdvantageDie = () => isSpecial() && mode() !== 'normal';
  const advantageIndex = () => hasAdvantageDie() ? 2 : undefined;
  const totalBonus = () => Number(props.scenario.bonus || 0) + Number(situationalBonus() || 0);
  const extraDie = () => mode() === 'disadvantage' ? dice.disadvantageDice : dice.advantageDice;
  const typeModes = createMemo(() => [
    { value: 'simple', label: i18n().simple },
    { value: 'special', label: i18n().special }
  ]);
  const advantageModes = createMemo(() => [
    { value: 'disadvantage', label: i18n().disadvantage },
    { value: 'normal', label: i18n().normal },
    { value: 'advantage', label: i18n().advantage }
  ]);
  const statusLabel = () => {
    if (!isSpecial()) return null;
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

  const changeRollType = (value) => {
    setRollType(value);
    setResult(undefined);
  };

  const changeSituationalBonus = (value) => {
    setSituationalBonus(Number(value));
    setResult(undefined);
  };

  const addDie = (type) => {
    setAdditionalDice((currentDice) => [...currentDice, type]);
    setResult(undefined);
  };

  const removeDie = (index) => {
    setAdditionalDice((currentDice) => currentDice.filter((_, dieIndex) => dieIndex !== index));
  };

  const requestRoll = async (command) => {
    const response = await createCharacterRollRequest(appState.accessToken, props.character.id, command);
    return response.result?.[0]?.result;
  };

  const calculateResult = (rolls) => {
    const diceTotal = rolls.reduce((sum, roll) => sum + roll[1], 0);
    if (!isSpecial()) return { ...result(), rolls, total: diceTotal + totalBonus(), status: undefined };

    const disadvantageAdjustment = mode() === 'disadvantage' ? 2 * rolls[advantageIndex()]?.[1] || 0 : 0;
    const total = diceTotal + totalBonus() - disadvantageAdjustment;
    const status = rolls[0][1] === rolls[1][1] ? 'crit_success' : rolls[0][1] > rolls[1][1] ? 'with_hope' : 'with_fear';
    return { ...result(), rolls, total, status };
  };

  const performRoll = async () => {
    setPending(true);
    const command = isSpecial()
      ? buildDaggerheartCommand({
          baseCommand: props.scenario.command || '/check attr empty',
          bonus: totalBonus(),
          dice: { ...dice, additionalDice: additionalDice() },
          mode: mode()
        })
      : buildCustomRollCommand({ dice: additionalDice(), modifier: totalBonus() });
    const rollResult = await requestRoll(command);
    if (rollResult) {
      const nextResult = isSpecial() ? rollResult : {
        ...rollResult,
        rolls: rollResult.rolls.filter((roll) => String(roll[0]).toLowerCase().includes('d'))
      };
      setResult(nextResult);
      setPending(false);
      return nextResult;
    }
    setPending(false);
    return undefined;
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

  onMount(() => props.onReady?.(performRoll));

  const previewDice = () => {
    const preview = [];
    if (isSpecial()) {
      preview.push({ type: dice.hopeDice, mode: 'hope', label: i18n().hope, onClick: () => cycleDie('hopeDice') });
      preview.push({ type: dice.fearDice, mode: 'fear', label: i18n().fear, onClick: () => cycleDie('fearDice') });
      if (hasAdvantageDie()) {
        preview.push({
          type: extraDie(),
          label: mode() === 'advantage' ? i18n().advantage : i18n().disadvantage
        });
      }
    }
    additionalDice().forEach((type, index) => preview.push({
      type,
      label: i18n().removeDie,
      onClick: () => removeDie(index)
    }));
    return preview;
  };

  return (
    <div class="roll-composer">
      <section class="roll-tray">
        <Show when={previewDice().length > 0} fallback={<p class="custom-roll-empty">{i18n().emptyDice}</p>}>
          <Show
            when={result()}
            fallback={
              <For each={previewDice()}>
                {(entry) =>
                  <RollDie
                    type={entry.type}
                    mode={entry.mode}
                    ariaLabel={entry.label}
                    title={entry.label}
                    onReroll={entry.onClick}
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
                  mode={isSpecial() && index() === 0 ? 'hope' : isSpecial() && index() === 1 ? 'fear' : undefined}
                  disabled={pending()}
                  onReroll={() => rerollDie(index())}
                  ariaLabel={i18n().reroll}
                  title={i18n().reroll}
                />
              }
            </For>
          </Show>
        </Show>
        <RollTotal result={result()} modifier={totalBonus()} label={i18n().result} statusLabel={statusLabel()} />
      </section>
      <Show when={!props.scenario.lockType}>
        <RollModeControl label={i18n().rollType} options={typeModes()} value={rollType()} onChange={changeRollType} />
      </Show>
      <Show when={isSpecial()}>
        <RollModeControl label={i18n().advantageMode} options={advantageModes()} value={mode()} onChange={changeMode} />
      </Show>
      <RollDicePicker label={isSpecial() ? i18n().additionalDice : i18n().addDice} onAdd={addDie} />
      <Input
        label={i18n().situationalBonus}
        type="number"
        inputmode="numeric"
        value={situationalBonus()}
        onInput={changeSituationalBonus}
      />
      <Show when={isSpecial()}>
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
      </Show>
      <Show when={!props.embedded}>
        <Button class="roll-submit" disabled={pending() || (!isSpecial() && additionalDice().length === 0)} onClick={performRoll}>{i18n().roll}</Button>
      </Show>
    </div>
  );
};
