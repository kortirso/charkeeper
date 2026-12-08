import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { createStore } from 'solid-js/store';

import {
  Hands, Body, Backpack, Storage, Upgrade, Drink, Spell, Melee, MeleeSmall, Range, Staff, Shield, Torch, Edit
} from '../../../assets';
import { Button, createSheet, Input, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { performResponse, localize } from '../../../helpers';
import {
  createEquipmentItemRequest, fetchAvailableItemsRequest, fetchEquipmentRequest,
  removeEquipmentItemRequest, updateEquipmentItemRequest
} from './api';
import { Currency } from './Currency';

const TRANSLATION = {
  en: {
    add: 'Add items',
    back: 'Back',
    catalogEmpty: 'No matching items.',
    delete: 'Delete',
    empty: 'No items here yet.',
    error: 'Could not update equipment.',
    hands: 'In hands',
    equipment: 'On body',
    backpack: 'In backpack',
    storage: 'In storage',
    hidden: 'GM storage',
    shared: 'Shared storage',
    loading: 'Loading equipment…',
    notes: 'Item note',
    moveTo: 'Move one to',
    price: 'Price',
    save: 'Save',
    search: 'Search by name',
    weight: 'Weight'
  },
  ru: {
    add: 'Добавить предметы',
    back: 'Назад',
    catalogEmpty: 'Подходящих предметов нет.',
    delete: 'Удалить',
    empty: 'Здесь пока нет предметов.',
    error: 'Не удалось обновить экипировку.',
    hands: 'В руках',
    equipment: 'На теле',
    backpack: 'В рюкзаке',
    storage: 'В хранилище',
    hidden: 'Хранилище мастера',
    shared: 'Общее хранилище',
    loading: 'Загружаем экипировку…',
    notes: 'Заметка о предмете',
    moveTo: 'Переместить один предмет в',
    price: 'Цена',
    save: 'Сохранить',
    search: 'Поиск по названию',
    weight: 'Вес'
  },
  es: {
    add: 'Añadir objetos',
    back: 'Volver',
    catalogEmpty: 'No hay objetos coincidentes.',
    delete: 'Eliminar',
    empty: 'Todavía no hay objetos aquí.',
    error: 'No se pudo actualizar el equipo.',
    hands: 'En las manos',
    equipment: 'En el cuerpo',
    backpack: 'En la mochila',
    storage: 'En el almacén',
    hidden: 'Almacén del DJ',
    shared: 'Almacén compartido',
    loading: 'Cargando equipo…',
    notes: 'Nota del objeto',
    moveTo: 'Mover uno a',
    price: 'Precio',
    save: 'Guardar',
    search: 'Buscar por nombre',
    weight: 'Peso'
  }
};

const DEFAULT_STATES = ['hands', 'equipment', 'backpack', 'storage'];
const ICONS = { hidden: Storage, shared: Storage, hands: Hands, equipment: Body, backpack: Backpack, storage: Storage };
const GROUP_ICONS = {
  melee: Melee, secondary: MeleeSmall, ranged: Range, magic: Staff, armor: Body, shield: Shield, consumable: Drink, recipe: Spell, upgrade: Upgrade, item: Torch
};

export const Equipment = (props) => {
  const [equipment, setEquipment] = createSignal(undefined);
  const [availableItems, setAvailableItems] = createSignal(undefined);

  const [catalogOpen, setCatalogOpen] = createSignal(false);
  const [activeGroupId, setActiveGroupId] = createSignal();
  const [editingItem, setEditingItem] = createSignal();

  const [search, setSearch] = createSignal('');
  const [editForm, setEditForm] = createStore({ states: {}, notes: '' });
  
  const { Sheet, openSheet, closeSheet } = createSheet();
  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const kind = () => props.forCampaign ? 'campaigns' : 'characters';
  const states = createMemo(() => props.states || (props.forCampaign
    ? (character()?.own ? ['hidden', 'shared'] : ['shared'])
    : DEFAULT_STATES));
  const loading = createMemo(() => equipment() === undefined);

  createEffect(() => {
    if (equipment()) return;

    const sortCallback = (a, b) => a.name > b.name;

    Promise.all([
      fetchEquipmentRequest(appState.accessToken, character().provider, kind(), character().id),
      fetchAvailableItemsRequest(appState.accessToken, character().provider)
    ]).then(
      ([characterItemsData, itemsData]) => { // eslint-disable-line solid/reactivity
        batch(() => {
          setEquipment(characterItemsData.items);
          setAvailableItems(itemsData.items.sort(props.sortCallback || sortCallback));
        });
      }
    );
  });

  const reloadCharacterItems = async () => {
    const result = await fetchEquipmentRequest(appState.accessToken, character().provider, kind(), character().id);
    performResponse(
      result,
      function() {
        setEquipment(result.items);
      }
    );
  }

  let reloadToken;
  createEffect(() => {
    const nextReloadToken = props.reloadToken;
    if (reloadToken === undefined) {
      reloadToken = nextReloadToken;
      return;
    }
    if (nextReloadToken === undefined || nextReloadToken === reloadToken) return;

    reloadToken = nextReloadToken;
    reloadCharacterItems();
  });

  const filteredItems = createMemo(() => {
    if (!availableItems()) return [];

    const query = search().trim().toLocaleLowerCase();
    if (!query) return availableItems();

    return availableItems().filter((item) => [item.name, item.original_name].some((name) => name?.toLocaleLowerCase().includes(query)));
  });

  const groups = createMemo(() => props.itemFilters || []);

  const activeGroup = createMemo(() => groups().find((group) => group.id === activeGroupId()) || groups()[0]);
  const activeGroupItems = createMemo(() => {
    const filter = activeGroup()?.callback;
    return filter ? filteredItems().filter(filter) : filteredItems();
  });

  const itemsInState = (state) => equipment().filter((item) => Number(item.states?.[state] || 0) > 0);

  const startEditing = (item) => batch(() => {
    setEditingItem(item);
    setEditForm({ states: { ...item.states }, notes: item.notes || '' });
    openSheet();
  });

  const moveOne = async (item, fromState, toState) => {
    if (loading() || Number(item.states?.[fromState] || 0) < 1) return;

    const nextStates = {
      ...item.states,
      [fromState]: Number(item.states[fromState]) - 1,
      [toState]: Number(item.states?.[toState] || 0) + 1
    };

    const result = await updateEquipmentItemRequest(
      appState.accessToken, character().provider, kind(), character().id, item.id, { states: nextStates, notes: item.notes || '' }
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReloadCharacter?.(item.kind);
        reloadCharacterItems();
      }
    );
  };

  const addItem = async (item) => {
    if (loading()) return;

    const result = await createEquipmentItemRequest(appState.accessToken, character().provider, kind(), character().id, item.id);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReloadCharacter?.(item.kind);
        reloadCharacterItems();
      }
    );
  };

  const saveItem = async () => {
    if (!editingItem() || loading()) return;

    const result = await updateEquipmentItemRequest(
      appState.accessToken, character().provider, kind(), character().id, editingItem().id,
      { states: editForm.states, notes: editForm.notes }
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        closeSheet();
        setEditingItem();
        props.onReloadCharacter?.(editingItem().kind);
      }
    );
  };

  const removeItem = async () => {
    if (!editingItem() || loading()) return;

    const result = await removeEquipmentItemRequest(appState.accessToken, character().provider, kind(), character().id, editingItem().id);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        closeSheet();
        setEditingItem();
        props.onReloadCharacter?.(editingItem().kind);
        reloadCharacterItems();
      }
    );
  };

  return (
    <section class="equipment" aria-busy={loading()}>
      {props.header}
      <Show when={props.currency}>
        <Currency character={character()} format={props.currency} onReplaceCharacter={props.onReplaceCharacter} />
      </Show>
      {props.middle}
      <Show when={!loading()} fallback={<div class="loading">{i18n().loading}</div>}>
        <Show
          when={!catalogOpen()}
          fallback={
            <div class="equipment-catalog">
              <div class="equipment-toolbar">
                <Input type="search" placeholder={i18n().search} value={search()} onInput={setSearch} />
                <Button onClick={() => setCatalogOpen(false)}>{i18n().back}</Button>
              </div>
              <Show when={groups().length > 0}>
                <div class="equipment-category-list" role="tablist" aria-label={i18n().add}>
                  <For each={groups()}>
                    {(group) =>
                      <button
                        type="button"
                        class="equipment-category"
                        classList={{ active: activeGroup()?.id === group.id }}
                        role="tab"
                        aria-label={group.title}
                        aria-selected={activeGroup()?.id === group.id}
                        title={group.title}
                        onClick={() => setActiveGroupId(group.id)}
                      >
                        <Dynamic component={GROUP_ICONS[group.icon]} size={20} />
                        <Show when={group.label}><span class="equipment-category-label">{group.label}</span></Show>
                      </button>
                    }
                  </For>
                </div>
              </Show>
              <section class="equipment-group">
                <Show when={activeGroup()}>
                  <h2>{activeGroup().title}</h2>
                </Show>
                <Show when={activeGroupItems().length > 0} fallback={<p class="empty-state">{i18n().catalogEmpty}</p>}>
                  <div class="equipment-catalog-list">
                    <For each={activeGroupItems()}>{(item) =>
                      <article class="equipment-catalog-item">
                        <div>
                          <strong>{item.name}</strong>
                          <Show when={item.original_name && locale() !== 'en'}><small>{item.original_name}</small></Show>
                        </div>
                        <div class="equipment-item-meta">
                          <Show when={props.withWeight && item.data?.weight !== undefined}><span>{i18n().weight}: {item.data.weight}</span></Show>
                          <Show when={props.withPrice && item.data?.price !== undefined}><span>{i18n().price}: {item.data.price / 100}</span></Show>
                          <Button size="small" disabled={loading()} onClick={() => addItem(item)}>+</Button>
                        </div>
                      </article>
                    }</For>
                  </div>
                </Show>
              </section>
            </div>
          }
        >
          <Button class="equipment-add" onClick={() => setCatalogOpen(true)}>{i18n().add}</Button>
          <div class="equipment-storages">
            <For each={states()}>
              {(state) =>
                <section class="equipment-storage">
                  <h2>{i18n()[state]}</h2>
                  <Show when={itemsInState(state).length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
                    <div class="equipment-items">
                      <For each={itemsInState(state)}>
                        {(item) =>
                          <article class="equipment-item">
                            <div>
                              <strong>
                                {item.name}
                                <Show when={item.states[state] > 1}><span> ×{item.states[state]}</span></Show>
                              </strong>
                              <Show when={item.notes}><small>{item.notes}</small></Show>
                            </div>
                            <div class="equipment-quick-actions">
                              <For each={states().filter((targetState) => targetState !== state)}>
                                {(targetState) =>
                                  <button
                                    type="button"
                                    class="equipment-quick-action"
                                    disabled={loading()}
                                    title={`${i18n().moveTo} «${i18n()[targetState]}»`}
                                    aria-label={`${i18n().moveTo} «${i18n()[targetState]}»`}
                                    onClick={() => moveOne(item, state, targetState)}
                                  >
                                    <Dynamic component={ICONS[targetState]} size={20} />
                                  </button>
                                }
                              </For>
                              <button
                                type="button"
                                class="equipment-quick-action"
                                disabled={loading()}
                                onClick={() => startEditing(item)}
                              >
                                <Edit size={20} />
                              </button>
                            </div>
                          </article>
                        }
                      </For>
                    </div>
                  </Show>
                </section>
              }
            </For>
          </div>
          <Sheet title={editingItem()?.name} closeLabel={i18n().back}>
            <Show when={editingItem()}>
              <div class="equipment-sheet-content">
                <div class="equipment-state-grid">
                  <For each={states()}>
                    {(state) =>
                      <Input
                        type="number"
                        min="0"
                        label={i18n()[state]}
                        value={editForm.states[state] || 0}
                        onInput={(value) => setEditForm('states', state, Math.max(0, Number.parseInt(value, 10) || 0))}
                      />
                    }
                  </For>
                </div>
                <TextArea rows="3" label={i18n().notes} value={editForm.notes} onInput={(value) => setEditForm('notes', value)} />
                <div class="form-actions form-actions-split">
                  <Button variant="danger" disabled={loading()} onClick={removeItem}>{i18n().delete}</Button>
                  <Button disabled={loading()} onClick={saveItem}>{i18n().save}</Button>
                </div>
              </div>
            </Show>
          </Sheet>
        </Show>
      </Show>
      {props.bottom}
    </section>
  );
};
