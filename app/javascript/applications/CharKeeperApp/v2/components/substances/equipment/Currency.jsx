import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../character/api';

const MAX_MONEY = 100000000;

const FORMATS = {
  dnd: [
    { id: 'copper', multiplier: 1 },
    { id: 'silver', multiplier: 10 },
    { id: 'gold', multiplier: 100 }
  ],
  daggerheart: [
    { id: 'coins', multiplier: 1 },
    { id: 'handfuls', multiplier: 10 },
    { id: 'bags', multiplier: 100 },
    { id: 'chests', multiplier: 1000 }
  ],
  gold: [
    { id: 'gold', multiplier: 1 }
  ],
  single: [
    { id: 'money', multiplier: 1 }
  ]
};

const TRANSLATION = {
  en: {
    amount: 'Amount',
    bags: 'Bags',
    chests: 'Chests',
    coins: 'Coins',
    copper: 'Copper',
    currency: 'Currency',
    gold: 'Gold',
    handfuls: 'Handfuls',
    measure: 'Change measure',
    money: 'Money',
    negativeMoney: 'Money cannot be negative.',
    silver: 'Silver',
    tooMuchMoney: 'The maximum amount is 100,000,000.',
    updateError: 'Could not update currency.'
  },
  ru: {
    amount: 'Количество',
    bags: 'Мешочки',
    chests: 'Сундучки',
    coins: 'Монеты',
    copper: 'Медь',
    currency: 'Валюта',
    gold: 'Золото',
    handfuls: 'Горсти',
    measure: 'Мера изменения',
    money: 'Деньги',
    negativeMoney: 'Количество денег не может быть отрицательным.',
    silver: 'Серебро',
    tooMuchMoney: 'Максимальное количество — 100 000 000.',
    updateError: 'Не удалось обновить валюту.'
  },
  es: {
    amount: 'Cantidad',
    bags: 'Bolsas',
    chests: 'Cofres',
    coins: 'Monedas',
    copper: 'Cobre',
    currency: 'Moneda',
    gold: 'Oro',
    handfuls: 'Puñados',
    measure: 'Medida del cambio',
    money: 'Dinero',
    negativeMoney: 'El dinero no puede ser negativo.',
    silver: 'Plata',
    tooMuchMoney: 'La cantidad máxima es 100 000 000.',
    updateError: 'No se pudo actualizar la moneda.'
  }
};

export const Currency = (props) => {
  const [measure, setMeasure] = createSignal();
  const [amount, setAmount] = createSignal(0);
  const [error, setError] = createSignal();
  const [saving, setSaving] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const denominations = createMemo(() => FORMATS[props.format] || FORMATS.single);
  const options = createMemo(() => Object.fromEntries(denominations().map((item) => [item.id, i18n()[item.id]])));
  const selectedDenomination = createMemo(() => denominations().find((item) => item.id === measure()) || denominations()[0]);

  const values = createMemo(() => {
    let remainder = Math.max(0, Number(props.character.money) || 0);

    return [...denominations()].reverse().reduce((result, denomination) => {
      result[denomination.id] = Math.trunc(remainder / denomination.multiplier);
      remainder %= denomination.multiplier;
      return result;
    }, {});
  });

  createEffect(() => {
    if (!denominations().some((item) => item.id === measure())) setMeasure(denominations()[0].id);
  });

  const updateMoney = async (direction) => {
    if (saving()) return;

    const change = Math.max(0, Number.parseInt(amount(), 10) || 0) * selectedDenomination().multiplier * direction;
    const money = (Number(props.character.money) || 0) + change;

    if (money < 0) return setError(i18n().negativeMoney);
    if (money > MAX_MONEY) return setError(i18n().tooMuchMoney);

    setSaving(true);
    setError();

    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      props.character.provider,
      props.character.id,
      { money }
    );

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        setSaving(false);
        setAmount(0);
        props.onReplaceCharacter(result.character);
      },
      function() { // eslint-disable-line solid/reactivity
        setSaving(false);
        setError(i18n().updateError);
      }
    );
  };

  return (
    <section class="currency" aria-busy={saving()}>
      <h2>{i18n().currency}</h2>
      <div
        class="currency-values"
        classList={{
          'currency-values-three': denominations().length === 3,
          'currency-values-four': denominations().length === 4
        }}
      >
        <For each={denominations()}>
          {(denomination) =>
            <div class="currency-value">
              <span>{i18n()[denomination.id]}</span>
              <strong>{values()[denomination.id]}</strong>
            </div>
          }
        </For>
      </div>
      <div class="currency-controls">
        <Show when={denominations().length > 1}>
          <Select label={i18n().measure} options={options()} selectedValue={measure()} onSelect={setMeasure} />
        </Show>
        <div class="currency-change">
          <Button size="small" variant="secondary" disabled={saving()} aria-label="−" onClick={() => updateMoney(-1)}>−</Button>
          <Input
            min="0"
            inputmode="numeric"
            label={i18n().amount}
            type="number"
            value={amount()}
            onInput={setAmount}
          />
          <Button size="small" disabled={saving()} aria-label="+" onClick={() => updateMoney(1)}>+</Button>
        </div>
      </div>
      <Show when={error()}><p class="form-error" role="alert">{error()}</p></Show>
    </section>
  );
};
