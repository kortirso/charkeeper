import { batch, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Checkbox, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize } from '../../../helpers';
import { performRestRequest } from './api';

const COMMON_TRANSLATION = {
  en: {
    complete: 'Rest completed',
    error: 'Could not complete the rest.',
    perform: 'Take a rest'
  },
  ru: {
    complete: 'Отдых завершён',
    error: 'Не удалось провести отдых.',
    perform: 'Провести отдых'
  },
  es: {
    complete: 'Descanso completado',
    error: 'No se pudo completar el descanso.',
    perform: 'Tomar un descanso'
  }
};

const DND_TRANSLATION = {
  en: {
    autoRolls: 'Roll hit dice automatically',
    long: 'Long rest',
    longDescription: 'Restore all hit points, spell slots, and half of the maximum Hit Dice.',
    short: 'Short rest',
    shortDescription: 'Spend Hit Dice to restore hit points. Constitution is added to each die.',
    spend: 'Spend d{{die}} Hit Dice'
  },
  ru: {
    autoRolls: 'Автоматически бросить кости хитов',
    long: 'Длинный отдых',
    longDescription: 'Восстановить все хиты, ячейки заклинаний и половину максимума костей хитов.',
    short: 'Короткий отдых',
    shortDescription: 'Потратить кости хитов для лечения. К каждой кости добавляется модификатор Телосложения.',
    spend: 'Потратить кости хитов d{{die}}'
  },
  es: {
    autoRolls: 'Tirar automáticamente los Dados de Golpe',
    long: 'Descanso largo',
    longDescription: 'Recupera todos los puntos de golpe, espacios de conjuro y la mitad de los Dados de Golpe máximos.',
    short: 'Descanso corto',
    shortDescription: 'Gasta Dados de Golpe para recuperar salud. Se suma Constitución a cada dado.',
    spend: 'Gastar Dados de Golpe d{{die}}'
  }
};

const PATHFINDER_TRANSLATION = {
  en: {
    description: 'Rest for about 8 hours: recover Hit Points, spell slots, preparation abilities, daily abilities, and magic item uses.'
  },
  ru: {
    description: 'Отдых около 8 часов восстановит ПЗ, ячейки заклинаний, способности подготовки, ежедневные способности и использования магических предметов.'
  },
  es: {
    description: 'Descansa unas 8 horas: recupera Puntos de Golpe, espacios de conjuro, habilidades de preparación, habilidades diarias y usos de objetos mágicos.'
  }
};

const COSMERE_TRANSLATION = {
  en: {
    autoRolls: 'Use recovery die (1d{{die}})',
    description: 'Choose a short or long rest to recover the appropriate resources.',
    lastRecovery: 'Recovery die result',
    long: 'Long rest',
    short: 'Short rest',
    type: 'Rest type'
  },
  ru: {
    autoRolls: 'Использовать кость восстановления (1d{{die}})',
    description: 'Выберите короткий или длинный отдых, чтобы восстановить соответствующие ресурсы.',
    lastRecovery: 'Результат кости восстановления',
    long: 'Длинный отдых',
    short: 'Короткий отдых',
    type: 'Тип отдыха'
  },
  es: {
    autoRolls: 'Usar dado de recuperación (1d{{die}})',
    description: 'Elige un descanso corto o largo para recuperar los recursos correspondientes.',
    lastRecovery: 'Resultado del dado de recuperación',
    long: 'Descanso largo',
    short: 'Descanso corto',
    type: 'Tipo de descanso'
  }
};

const NIMBLE_TRANSLATION = {
  en: {
    autoRolls: 'Roll recovery dice automatically (d{{die}})',
    combat: 'After combat',
    description: 'Choose the kind of rest and, for field rests, how many recovery dice to spend.',
    field: 'Field rest',
    lastRecovery: 'Recovery result',
    longField: 'Long field rest',
    safe: 'Safe rest',
    spend: 'Recovery dice to spend',
    type: 'Rest type'
  },
  ru: {
    autoRolls: 'Автоматически бросить кости восстановления (d{{die}})',
    combat: 'После сражения',
    description: 'Выберите вид отдыха, а для полевого отдыха — количество костей восстановления.',
    field: 'Полевой отдых',
    lastRecovery: 'Результат восстановления',
    longField: 'Длинный полевой отдых',
    safe: 'Безопасный отдых',
    spend: 'Потратить костей восстановления',
    type: 'Тип отдыха'
  },
  es: {
    autoRolls: 'Tirar automáticamente dados de recuperación (d{{die}})',
    combat: 'Después del combate',
    description: 'Elige el tipo de descanso y, para descansos de campo, cuántos dados gastar.',
    field: 'Descanso de campo',
    lastRecovery: 'Resultado de recuperación',
    longField: 'Descanso de campo largo',
    safe: 'Descanso seguro',
    spend: 'Dados de recuperación para gastar',
    type: 'Tipo de descanso'
  }
};

const DC20_TRANSLATION = {
  en: {
    turn: 'End turn',
    inactivePeriods: '4-hour periods without activity',
    failedSave: 'Failed the Might save against DC',
    exhaustionHint: 'Each inactive period removes one level of Exhaustion. Count only the remaining period if you already took a half long rest.',
    combat: 'After combat',
    completeLong: 'Complete long rest',
    description: 'Choose the rest duration. Quick and short rests can spend Rest Points to recover health.',
    full: 'Full rest',
    halfLong: 'Half long rest',
    quick: 'Quick rest',
    short: 'Short rest',
    spend: 'Rest Points to spend',
    type: 'Rest type'
  },
  ru: {
    turn: 'Завершить ход',
    inactivePeriods: 'Периоды по 4 часа без активности',
    failedSave: 'Провален спасбросок мощи против СЛ',
    exhaustionHint: 'Каждый такой период снимает один уровень истощения. Если первая половина отдыха уже учтена, укажите только вторую.',
    combat: 'После сражения',
    completeLong: 'Длинный отдых',
    description: 'Выберите длительность отдыха. При быстром и коротком отдыхе можно потратить очки отдыха на лечение.',
    full: 'Полный отдых',
    halfLong: 'Частично длинный отдых',
    quick: 'Быстрый отдых',
    short: 'Короткий отдых',
    spend: 'Потратить очков отдыха',
    type: 'Тип отдыха'
  },
  es: {
    turn: 'Fin del turno',
    inactivePeriods: 'Periodos de 4 horas sin actividad',
    failedSave: 'Fallaste la salvación de Poder contra CD',
    exhaustionHint: 'Cada periodo sin actividad elimina un nivel de agotamiento. Si ya completaste medio descanso, cuenta solo la segunda mitad.',
    combat: 'Después del combate',
    completeLong: 'Descanso largo completo',
    description: 'Elige la duración. Los descansos rápidos y cortos pueden gastar Puntos de Descanso para curar.',
    full: 'Descanso completo',
    halfLong: 'Medio descanso largo',
    quick: 'Descanso rápido',
    short: 'Descanso corto',
    spend: 'Puntos de Descanso para gastar',
    type: 'Tipo de descanso'
  }
};

const interpolate = (value, replacements) => Object.entries(replacements).reduce(
  (result, [key, replacement]) => result.replace(`{{${key}}}`, replacement), value
);

const RestFeedback = (props) => (
  <Show when={props.message}>
    <p class="rest-feedback" classList={{ error: props.error }} role={props.error ? 'alert' : 'status'}>{props.message}</p>
  </Show>
);

const numericOptions = (maximum, includeZero = true) => {
  const entries = Array.from({ length: Math.max(0, Number(maximum) || 0) }, (_, index) => index + 1)
    .map((value) => [String(value), String(value)]);
  if (includeZero) entries.unshift(['0', '0']);

  return Object.fromEntries(entries);
};

export const Pathfinder2Rest = (props) => {
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const common = createMemo(() => localize(COMMON_TRANSLATION, locale()));
  const i18n = createMemo(() => localize(PATHFINDER_TRANSLATION, locale()));

  const performRest = async () => {
    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      constitution: props.character.abilities?.con,
      health_limit: props.character.health?.max
    });

    if (isSuccessResponse(result)) {
      await props.onReloadCharacter?.();
      setError(false);
      setFeedback(common().complete);
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || common().error);
    }
  };

  return (
    <div class="rest-form">
      <p class="rest-description">{i18n().description}</p>
      <RestFeedback message={feedback()} error={error()} />
      <Button onClick={performRest}>{common().perform}</Button>
    </div>
  );
};

export const DndRest = (props) => {
  const [makeRolls, setMakeRolls] = createSignal(false);
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);
  const [restOptions, setRestOptions] = createSignal({ d6: 0, d8: 0, d10: 0, d12: 0 });

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const common = createMemo(() => localize(COMMON_TRANSLATION, locale()));
  const i18n = createMemo(() => localize(DND_TRANSLATION, locale()));

  const hitDice = () => Object.entries(props.character.hit_dice || {}).filter(([, maximum]) => Number(maximum) > 0);

  const availableDice = (die, maximum) => Math.max(
    0, Number(maximum) - Number(props.character.spent_hit_dice?.[die] || 0)
  );

  const updateDie = (die, maximum, value) => {
    const amount = Math.min(availableDice(die, maximum), Math.max(0, Number(value) || 0));
    setRestOptions((current) => ({ ...current, [`d${die}`]: amount }));
  };

  const performRest = async (value) => {
    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      value,
      options: restOptions(),
      make_rolls: makeRolls()
    });

    if (isSuccessResponse(result)) {
      await props.onReloadCharacter?.();
      batch(() => {
        setRestOptions({ d6: 0, d8: 0, d10: 0, d12: 0 });
        setMakeRolls(false);
        setError(false);
        setFeedback(common().complete);
      });
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || common().error);
    }
  };

  return (
    <div class="rest-form">
      <section class="rest-option-card">
        <h3>{i18n().short}</h3>
        <p>{i18n().shortDescription}</p>
        <div class="rest-dice-grid">
          <For each={hitDice()}>
            {([die, maximum]) =>
              <Input
                type="number"
                min="0"
                max={availableDice(die, maximum)}
                label={interpolate(i18n().spend, { die })}
                value={restOptions()[`d${die}`]}
                onInput={(value) => updateDie(die, maximum, value)}
              />
            }
          </For>
        </div>
        <Checkbox checked={makeRolls()} label={i18n().autoRolls} onChange={setMakeRolls} />
        <Button onClick={() => performRest('short_rest')}>{i18n().short}</Button>
      </section>
      <section class="rest-option-card">
        <h3>{i18n().long}</h3>
        <p>{i18n().longDescription}</p>
        <Button variant="secondary" onClick={() => performRest('long_rest')}>{i18n().long}</Button>
      </section>
      <RestFeedback message={feedback()} error={error()} />
    </div>
  );
};

export const CosmereRest = (props) => {
  const [value, setValue] = createSignal();
  const [makeRolls, setMakeRolls] = createSignal(false);
  const [recovery, setRecovery] = createSignal();
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const common = createMemo(() => localize(COMMON_TRANSLATION, locale()));
  const i18n = createMemo(() => localize(COSMERE_TRANSLATION, locale()));

  const types = createMemo(() => ({ short: i18n().short, long: i18n().long }));

  const performRest = async () => {
    if (!value()) return;
    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      rest: {
        value: value(),
        make_rolls: makeRolls(),
        recovery_die: props.character.recovery_die,
        health_max: props.character.health_max,
        focus_max: props.character.focus_max
      }
    });

    if (isSuccessResponse(result)) {
      props.onReplaceCharacter?.(result.character);
      batch(() => {
        setRecovery(result.recovery);
        setValue();
        setMakeRolls(false);
        setError(false);
        setFeedback(common().complete);
      });
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || common().error);
    }
  };

  return (
    <div class="rest-form">
      <p class="rest-description">{i18n().description}</p>
      <Select label={i18n().type} options={types()} value={value()} onChange={setValue} />
      <Show when={value() === 'short'}>
        <Checkbox
          checked={makeRolls()}
          label={interpolate(i18n().autoRolls, { die: props.character.recovery_die })}
          onChange={setMakeRolls}
        />
      </Show>
      <Show when={recovery() !== undefined && recovery() !== null}>
        <p class="rest-result">{i18n().lastRecovery}: <strong>{recovery()}</strong></p>
      </Show>
      <RestFeedback message={feedback()} error={error()} />
      <Button disabled={!value()} onClick={performRest}>{common().perform}</Button>
    </div>
  );
};

export const NimbleRest = (props) => {
  const [value, setValue] = createSignal();
  const [spendRestPoints, setSpendRestPoints] = createSignal('0');
  const [makeRolls, setMakeRolls] = createSignal(false);
  const [recovery, setRecovery] = createSignal();
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const common = createMemo(() => localize(COMMON_TRANSLATION, locale()));
  const i18n = createMemo(() => localize(NIMBLE_TRANSLATION, locale()));

  const types = createMemo(() => ({
    combat_rest: i18n().combat,
    field_rest: i18n().field,
    long_field_rest: i18n().longField,
    safe_rest: i18n().safe
  }));

  const availableDice = () => Math.max(
    0, Number(props.character.hit_die_max || 0) - Number(props.character.hit_die_spent || 0)
  );

  const selectType = (nextValue) => {
    batch(() => {
      setValue(nextValue);
      setSpendRestPoints('0');
      setMakeRolls(false);
    });
  };

  const performRest = async () => {
    if (!value()) return;
    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      character: {
        value: value(),
        hit_die_spend: Number(spendRestPoints()),
        hit_die: props.character.hit_die,
        make_rolls: makeRolls()
      }
    });

    if (isSuccessResponse(result)) {
      props.onReplaceCharacter?.(result.character);
      batch(() => {
        setRecovery(result.recovery);
        setValue();
        setSpendRestPoints('0');
        setMakeRolls(false);
        setError(false);
        setFeedback(common().complete);
      });
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || common().error);
    }
  };

  return (
    <div class="rest-form">
      <p class="rest-description">{i18n().description}</p>
      <Select label={i18n().type} options={types()} value={value()} onChange={selectType} />
      <Show when={['field_rest', 'long_field_rest'].includes(value())}>
        <Select
          label={i18n().spend}
          options={numericOptions(availableDice())}
          value={spendRestPoints()}
          onChange={setSpendRestPoints}
        />
        <Checkbox
          checked={makeRolls()}
          label={interpolate(i18n().autoRolls, { die: props.character.hit_die })}
          onChange={setMakeRolls}
        />
      </Show>
      <Show when={recovery() !== undefined && recovery() !== null}>
        <p class="rest-result">{i18n().lastRecovery}: <strong>{recovery()}</strong></p>
      </Show>
      <RestFeedback message={feedback()} error={error()} />
      <Button disabled={!value()} onClick={performRest}>{common().perform}</Button>
    </div>
  );
};

export const Dc20Rest = (props) => {
  const [value, setValue] = createSignal();
  const [inactive, setInactive] = createSignal('0');
  const [failedSave, setFailedSave] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [spendRestPoints, setSpendRestPoints] = createSignal('0');
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const common = createMemo(() => localize(COMMON_TRANSLATION, locale()));
  const i18n = createMemo(() => localize(DC20_TRANSLATION, locale()));

  const types = createMemo(() => ({
    turn: i18n().turn,
    combat: i18n().combat,
    quick: i18n().quick,
    short: i18n().short,
    half_long: i18n().halfLong,
    complete_long: i18n().completeLong,
    full: i18n().full
  }));

  const periods = () => value() === 'complete_long' && props.character.first_rest_inactive == null ? 2 : 1;
  const needsSave = () => value() === 'complete_long' && !props.character.first_rest_inactive && Number(inactive()) === 0;
  const onPeriods = (count) => {
    setInactive(count);
    setFailedSave(false);
  };

  const selectType = (nextValue) => {
    setValue(nextValue);
    onPeriods(nextValue === 'complete_long' && !props.character.first_rest_inactive ? '1' : '0');
    setFeedback();
    setSpendRestPoints('0');
  };

  const performRest = async () => {
    if (!value() || pending()) return;
    setPending(true);
    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      character: {
        value: value(),
        options: {
          spend_rest_points: Number(spendRestPoints()),
          inactive_periods: Number(inactive()),
          might_save_failed: needsSave() && failedSave()
        }
      }
    });

    if (isSuccessResponse(result)) {
      await props.onReloadCharacter?.();
      batch(() => {
        setValue();
        setSpendRestPoints('0');
        setError(false);
        setFeedback(common().complete);
      });
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || common().error);
    }
    setPending(false);
  };

  return (
    <div class="rest-form">
      <p class="rest-description">{i18n().description}</p>
      <Select label={i18n().type} options={types()} value={value()} onChange={selectType} />
      <Show when={['quick', 'short'].includes(value())}>
        <Select
          label={i18n().spend}
          options={numericOptions(props.character.rest_points?.current)}
          value={spendRestPoints()}
          onChange={setSpendRestPoints}
        />
      </Show>
      <Show when={['half_long', 'complete_long'].includes(value())}>
        <Select label={i18n().inactivePeriods} options={numericOptions(periods())} value={inactive()} onChange={onPeriods} />
        <p class="rest-description">{i18n().exhaustionHint}</p>
        <Show when={needsSave()}>
          <Checkbox
            label={`${i18n().failedSave} ${props.character.exhaustion_dc}`}
            checked={failedSave()}
            onChange={setFailedSave}
          />
        </Show>
      </Show>
      <RestFeedback message={feedback()} error={error()} />
      <Button disabled={!value() || pending()} onClick={performRest}>{common().perform}</Button>
    </div>
  );
};
