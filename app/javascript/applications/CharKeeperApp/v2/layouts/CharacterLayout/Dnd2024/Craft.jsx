import { createMemo, createResource, createSignal, Show, batch } from 'solid-js';

import { Button, Input, Select } from '../../../components';
import { useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { useDndLocale } from '../Dnd5/locale';
import { createCraft, fetchCrafts } from './api';

const TRANSLATION = {
  en: {
    empty: 'Add a tool to your inventory and mark it under Proficiencies to start crafting.',
    tool: 'Tool',
    item: 'Item to craft',
    noRecipes: 'No recipes for this tool.',
    amount: 'Quantity',
    price: 'Total price (cp)',
    funds: 'Available copper',
    time: 'Workdays',
    craft: 'Craft',
    crafted: 'Added to backpack'
  },
  ru: {
    empty: 'Для крафта добавьте инструмент в инвентарь и отметьте его во «Владениях».',
    tool: 'Инструмент',
    item: 'Что изготовить',
    noRecipes: 'Для этого инструмента нет рецептов.',
    amount: 'Количество',
    price: 'Общая цена в медяках',
    funds: 'Доступно медяков',
    time: 'Рабочих дней',
    craft: 'Изготовить',
    crafted: 'Добавлено в рюкзак'
  },
  es: {
    empty: 'Añade una herramienta al inventario y márcala en Competencias para fabricar objetos.',
    tool: 'Herramienta',
    item: 'Objeto a fabricar',
    noRecipes: 'No hay recetas para esta herramienta.',
    amount: 'Cantidad',
    price: 'Precio total en cobre',
    funds: 'Cobre disponible',
    time: 'Días de trabajo',
    craft: 'Fabricar',
    crafted: 'Añadido a la mochila'
  }
};

export const DndCraft = (props) => {
  const [toolId, setToolId] = createSignal();
  const [itemId, setItemId] = createSignal();
  const [amount, setAmount] = createSignal(1);
  const [price, setPrice] = createSignal();
  const [crafted, setCrafted] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const currentLocale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const [tools] = createResource(() => props.character.id, async (id) => (await fetchCrafts(appState.accessToken, id)).tools);

  const choices = (items) => Object.fromEntries(items.map((item) => [item.id, localize(item.name, currentLocale())]));
  const recipes = createMemo(() => tools()?.find((tool) => tool.id === toolId())?.items || []);
  const item = createMemo(() => recipes().find((recipe) => recipe.id === itemId()));
  const total = () => price() ?? Math.trunc(item().price_per_item * amount());
  const validAmount = () => Number.isSafeInteger(Number(amount())) && amount() > 0;
  const validPrice = () => total() !== '' && Number.isSafeInteger(Number(total())) && total() >= 0 && total() <= props.character.money;

  const changeAmount = (value) => batch(() => {
    setAmount(value);
    setPrice(undefined);
    setCrafted(undefined);
  });

  const changePrice = (value) => batch(() => {
    setPrice(value);
    setCrafted(undefined);
  });

  const selectItem = (value) => batch(() => {
    setItemId(value);
    changeAmount(1);
  });

  const selectTool = (value) => batch(() => {
    setToolId(value);
    selectItem(recipes().length === 1 ? recipes()[0].id : undefined);
  });

  const craft = async () => {
    if (pending() || !item() || !validAmount() || !validPrice()) return;

    setPending(true);
    const result = await createCraft(appState.accessToken, props.character.id, itemId(), Number(amount()), Number(total()));
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        setCrafted(`${localize(item().name, currentLocale())} × ${amount()}`);
        props.onReloadCharacter();
      }
    );
    setPending(false);
  };

  return (
    <section class="dnd-panel" aria-busy={tools.loading}>
      <Show when={tools()} fallback={<div class="loading">…</div>}>
        <div class="dnd-craft">
          <Show when={tools().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <Select searchable label={i18n().tool} options={choices(tools())} value={toolId()} disabled={pending()} onChange={selectTool} />
            <Show when={toolId()}>
              <Show when={recipes().length} fallback={<p class="empty-state">{i18n().noRecipes}</p>}>
                <Select searchable label={i18n().item} options={choices(recipes())} value={itemId()} disabled={pending()} onChange={selectItem} />
              </Show>
            </Show>
            <Show when={item()}>
              <div class="dnd-inputs">
                <Input type="number" min="1" label={i18n().amount} value={amount()} disabled={pending()} onInput={changeAmount} />
                <Input type="number" min="0" label={i18n().price} value={total()} disabled={pending()} onInput={changePrice} />
              </div>
              <p>{i18n().funds} · {props.character.money}</p>
              <Show when={validAmount() && item().output_per_day > 0}>
                <p>{i18n().time} · {Number((amount() / item().output_per_day).toPrecision(4))}</p>
              </Show>
              <Button disabled={pending() || !validAmount() || !validPrice()} onClick={craft}>{i18n().craft}</Button>
              <Show when={crafted()}><p role="status">{i18n().crafted} · {crafted()}</p></Show>
            </Show>
          </Show>
        </div>
      </Show>
    </section>
  );
};
