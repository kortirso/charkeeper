import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { addLootItemRequest, fetchLootTablesRequest, rollLootTableRequest } from './lootApi';

const TRANSLATION = {
  en: {
    add: 'Add to backpack',
    dice: 'Number of d12',
    empty: 'Loot tables are not available yet.',
    kind: 'Item type',
    kinds: {
      consumable: 'Consumable',
      item: 'Item'
    },
    loading: 'Loading loot tables…',
    part: 'Table section',
    rarities: {
      common: 'Common',
      legendary: 'Legendary',
      rare: 'Rare',
      uncommon: 'Uncommon',
      very_rare: 'Very rare'
    },
    rarity: 'Rarity',
    roll: 'Roll',
    rolling: 'Rolling…',
    table: 'Loot table',
    title: 'Loot tables'
  },
  ru: {
    add: 'Добавить в рюкзак',
    dice: 'Количество d12',
    empty: 'Таблицы лута пока недоступны.',
    kind: 'Тип предмета',
    kinds: {
      consumable: 'Расходник',
      item: 'Предмет'
    },
    loading: 'Загружаем таблицы лута…',
    part: 'Раздел таблицы',
    rarities: {
      common: 'Обычная',
      legendary: 'Легендарная',
      rare: 'Редкая',
      uncommon: 'Необычная',
      very_rare: 'Очень редкая'
    },
    rarity: 'Редкость',
    roll: 'Бросить',
    rolling: 'Бросаем…',
    table: 'Таблица лута',
    title: 'Таблицы лута'
  },
  es: {
    add: 'Añadir a la mochila',
    dice: 'Número de d12',
    empty: 'Las tablas de botín aún no están disponibles.',
    kind: 'Tipo de objeto',
    kinds: {
      consumable: 'Consumible',
      item: 'Objeto'
    },
    loading: 'Cargando tablas de botín…',
    part: 'Sección de la tabla',
    rarities: {
      common: 'Común',
      legendary: 'Legendaria',
      rare: 'Rara',
      uncommon: 'Poco común',
      very_rare: 'Muy rara'
    },
    rarity: 'Rareza',
    roll: 'Tirar',
    rolling: 'Tirando…',
    table: 'Tabla de botín',
    title: 'Tablas de botín'
  }
};

const rangeOptions = (minimum, maximum) => Object.fromEntries(
  Array.from({ length: maximum - minimum + 1 }, (_item, index) => {
    const value = minimum + index;
    return [String(value), String(value)];
  })
);

export const DaggerheartLootTable = (props) => {
  const [lootTables, setLootTables] = createSignal(undefined);
  const [selectedTableId, setSelectedTableId] = createSignal();
  const [dice, setDice] = createSignal('1');
  const [rarity, setRarity] = createSignal();
  const [kind, setKind] = createSignal();
  const [part, setPart] = createSignal();
  const [result, setResult] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const selectedTable = createMemo(() => lootTables()?.find((table) => table.id === selectedTableId()));
  const configuration = createMemo(() => selectedTable()?.configuration || {});
  const tableOptions = createMemo(() => Object.fromEntries(
    (lootTables() || []).map((table) => [table.id, localize(table.title, locale())])
  ));

  createEffect(() => {
    if (lootTables() !== undefined) return;

    fetchLootTablesRequest(appState.accessToken).then((response) => {
      if (!response.loot_tables) return;

      batch(() => {
        setLootTables(response.loot_tables);
        setSelectedTableId(response.loot_tables[0]?.id);
      });
    });
  });

  createEffect(() => {
    if (lootTables() === undefined) return;

    const table = selectedTable();
    if (!table) return;

    const options = table.configuration.options || {};
    batch(() => {
      setDice(String(options.dice?.min || 1));
      setRarity(options.rarity?.[0]);
      setKind(options.kinds?.[0]);
      setPart(table.configuration.parts?.[0]?.id);
      setResult();
    });
  });

  const payload = () => {
    switch (selectedTable()?.mode) {
      case 'std': return { dice: Number(dice()) };
      case 'alt': return { rarity: rarity(), kind: kind() };
      case 'part': return { part: part() };
      default: return {};
    }
  };

  const roll = async () => {
    if (!selectedTable() || pending()) return;

    setPending(true);
    const response = await rollLootTableRequest(appState.accessToken, selectedTable().id, payload());
    performResponse(
      response,
      function() {
        batch(() => {
          setPending(false);
          setResult(response);
        });
      },
      function() {
        setPending(false);
      }
    );
  };

  const addItem = async (item) => {
    if (pending()) return;

    setPending(true);
    const response = await addLootItemRequest(appState.accessToken, props.character.id, item.token);
    performResponse(
      response,
      function() { // eslint-disable-line solid/reactivity
        batch(() => {
          setPending(false);
          setResult((current) => ({ ...current, items: current.items.filter((candidate) => candidate.token !== item.token) }));
        });
        props.onItemAdded();
      },
      function() {
        setPending(false);
      }
    );
  };

  return (
    <section class="loot-table" aria-busy={pending()}>
      <h2>{i18n().title}</h2>
      <Show when={lootTables() !== undefined} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show when={lootTables().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <Select label={i18n().table} options={tableOptions()} selectedValue={selectedTableId()} onSelect={setSelectedTableId} />
          <div class="loot-table-controls">
            <Show when={selectedTable()?.mode === 'std'}>
              <Select
                label={i18n().dice}
                options={rangeOptions(configuration().options.dice.min, configuration().options.dice.max)}
                selectedValue={dice()}
                onSelect={setDice}
              />
            </Show>
            <Show when={selectedTable()?.mode === 'alt'}>
              <Select
                label={i18n().rarity}
                options={Object.fromEntries(configuration().options.rarity.map((value) => [value, i18n().rarities[value]]))}
                selectedValue={rarity()}
                onSelect={setRarity}
              />
              <Select
                label={i18n().kind}
                options={Object.fromEntries(configuration().options.kinds.map((value) => [value, i18n().kinds[value]]))}
                selectedValue={kind()}
                onSelect={setKind}
              />
            </Show>
            <Show when={selectedTable()?.mode === 'part'}>
              <Select
                label={i18n().part}
                options={Object.fromEntries(configuration().parts.map((value) => [value.id, localize(value.name, locale())]))}
                selectedValue={part()}
                onSelect={setPart}
              />
            </Show>
            <Button disabled={pending()} onClick={roll}>{pending() ? i18n().rolling : i18n().roll}</Button>
          </div>
          <Show when={result()?.items?.length > 0}>
            <div class="loot-table-results">
              <For each={result().items}>
                {(item) =>
                  <article class="loot-table-result">
                    <div>
                      <strong>{localize(item.name, locale())}</strong>
                      <p>{localize(item.description, locale())}</p>
                    </div>
                    <Button size="small" disabled={pending()} onClick={() => addItem(item)}>{i18n().add}</Button>
                  </article>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
