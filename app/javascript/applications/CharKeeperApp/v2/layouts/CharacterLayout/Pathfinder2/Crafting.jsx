import { createMemo, createSignal, Show } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { createEquipmentItemRequest } from '../../../components/substances/equipment/api';

export const CRAFT_TRANSLATION = {
  en: {
    title: 'Craft calculator',
    dc: 'Crafting DC',
    time: 'Crafting time (days)',
    amount: 'Items produced',
    days: 'Additional days',
    grade: 'Check result',
    results: ['Critical failure', 'Failure', 'Success', 'Critical success'],
    price: 'Crafting cost (gp)',
    save: 'Add crafted items',
    learn: 'Add formula',
    learned: 'Formula learned',
    forget: 'Remove formula',
    empty: 'No formulas learned.',
    loading: 'Loading formulas…',
    close: 'Close'
  },
  ru: {
    title: 'Калькулятор крафта',
    dc: 'Сложность ремесла',
    time: 'Время крафта (дни)',
    amount: 'Количество предметов',
    days: 'Дополнительные дни',
    grade: 'Результат проверки',
    results: ['Критический провал', 'Провал', 'Успех', 'Критический успех'],
    price: 'Цена крафта (зм)',
    save: 'Добавить созданные предметы',
    learn: 'Добавить формулу',
    learned: 'Формула изучена',
    forget: 'Удалить формулу',
    empty: 'Нет изученных формул.',
    loading: 'Загрузка формул…',
    close: 'Закрыть'
  },
  es: {
    title: 'Calculadora de fabricación',
    dc: 'CD de fabricación',
    time: 'Tiempo de fabricación (días)',
    amount: 'Cantidad de objetos',
    days: 'Días adicionales',
    grade: 'Resultado de la prueba',
    results: ['Fallo crítico', 'Fallo', 'Éxito', 'Éxito crítico'],
    price: 'Coste de fabricación (po)',
    save: 'Añadir objetos fabricados',
    learn: 'Añadir fórmula',
    learned: 'Fórmula aprendida',
    forget: 'Quitar fórmula',
    empty: 'No hay fórmulas aprendidas.',
    loading: 'Cargando fórmulas…',
    close: 'Cerrar'
  }
};
const LEVELS = {
  0: { 1: 5, 2: 5, 3: 5, 4: 5 },
  1: { 1: 20, 2: 20, 3: 20, 4: 20 },
  2: { 1: 30, 2: 30, 3: 30, 4: 30 },
  3: { 1: 50, 2: 50, 3: 50, 4: 50 },
  4: { 1: 70, 2: 80, 3: 80, 4: 80 },
  5: { 1: 90, 2: 100, 3: 100, 4: 100 },
  6: { 1: 150, 2: 200, 3: 200, 4: 200 },
  7: { 1: 200, 2: 250, 3: 250, 4: 250 },
  8: { 1: 250, 2: 300, 3: 300, 4: 300 },
  9: { 1: 300, 2: 400, 3: 400, 4: 400 },
  10: { 1: 400, 2: 500, 3: 600, 4: 600 },
  11: { 1: 500, 2: 600, 3: 800, 4: 800 },
  12: { 1: 600, 2: 800, 3: 1000, 4: 1000 },
  13: { 1: 700, 2: 1000, 3: 1500, 4: 1500 },
  14: { 1: 800, 2: 1500, 3: 2000, 4: 2000 },
  15: { 1: 1000, 2: 2000, 3: 2800, 4: 2800 },
  16: { 1: 1300, 2: 2500, 3: 3600, 4: 4000 },
  17: { 1: 1500, 2: 3000, 3: 4500, 4: 5500 },
  18: { 1: 2000, 2: 4500, 3: 7000, 4: 9000 },
  19: { 1: 3000, 2: 6000, 3: 10000, 4: 13000 },
  20: { 1: 4000, 2: 7500, 3: 15000, 4: 20000 }
}

export const Pathfinder2Crafting = (props) => {
  const [amount, setAmount] = createSignal(1);
  const [days, setDays] = createSignal(0);
  const [grade, setGrade] = createSignal('2');
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(CRAFT_TRANSLATION, locale()));

  const skill = () => props.character.skills.find((entry) => entry.slug === 'crafting')?.level || 1;
  const dc = () => 14 + Math.floor(Number(props.item.data?.level || 0) / 3);

  const time = () => (props.hasFormula ? 1 : 2) * (props.item.kind === 'consumables' ? Math.ceil(amount() / 4) : amount()) + days();

  const price = () => {
    const base = Number(props.item.data?.price || 0);
    if (grade() === '0') return amount() * base / 20;
    if (grade() === '1') return 0;

    const level = Math.min(20, props.character.level + (grade() === '3' ? 1 : 0));
    const savings = Math.max(LEVELS[level]?.[skill()] || 0, 20) * days();
    return amount() * Math.max(base - savings, base / 2);
  };

  const craft = async () => {
    if (pending() || Number(grade()) < 2) return;

    setPending(true);
    try {
      const result = await createEquipmentItemRequest(
        appState.accessToken, 'pathfinder2', 'characters', props.character.id, props.item.id, amount()
      );
      if (result.result === 'ok') props.onComplete(props.item.kind);
    } finally {
      setPending(false);
    }
  };

  return (
    <div class="pathfinder-panel">
      <h2>{props.item.name}</h2>
      <p>{i18n().dc} · {dc()}</p>
      <Input type="number" min="1" step="1" label={i18n().amount} value={amount()} onInput={(value) => setAmount(Math.max(1, Number.parseInt(value, 10) || 1))} />
      <Input type="number" min="0" step="1" label={i18n().days} value={days()} onInput={(value) => setDays(Math.max(0, Number.parseInt(value, 10) || 0))} />
      <Select label={i18n().grade} options={Object.fromEntries(i18n().results.entries())} value={grade()} onChange={setGrade} />
      <p>{i18n().time} · {time()}</p>
      <p>{i18n().price} · {price() / 100}</p>
      <Show when={Number(grade()) >= 2}>
        <Button disabled={pending()} onClick={craft}>{i18n().save}</Button>
      </Show>
    </div>
  );
};
