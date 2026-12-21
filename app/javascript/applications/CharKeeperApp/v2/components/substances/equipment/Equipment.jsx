import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { createStore } from 'solid-js/store';

import {
  Hands, Body, Backpack, Storage, Upgrade, Drink, Spell, Melee, MeleeSmall, Range, Staff, Shield, Torch, Edit, Campaigns
} from '../../../assets';
import { Button, createSheet, Input, Select, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { performResponse, localize } from '../../../helpers';
import {
  createEquipmentItemRequest, fetchAvailableItemsRequest, fetchEquipmentRequest,
  consumeEquipmentItemRequest, removeEquipmentItemRequest, sendEquipmentItemRequest, updateEquipmentItemRequest
} from './api';
import { Currency } from './Currency';
import { ItemDetails, itemWeight, isLightBulk } from './ItemDetails';
import { itemPrice } from './itemProperties';
import { ItemUpgrade } from './ItemUpgrade';

const TRANSLATION = {
  en: {
    add: 'Add items',
    back: 'Back',
    catalogEmpty: 'No matching items.',
    charges: 'Charges',
    chargesHelp: 'Charges are available only when the total item quantity is 1.',
    chargesMax: 'max',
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
    upgrade: 'Upgrade',
    weight: 'Weight',
    load: 'Carried weight',
    light: 'Light items',
    details: 'Item details',
    consume: 'Use item',
    bonusEffect: 'Apply item bonus',
    send: 'Send to campaign',
    campaign: 'Campaign',
    amount: 'Quantity'
  },
  ru: {
    add: 'Добавить предметы',
    back: 'Назад',
    catalogEmpty: 'Подходящих предметов нет.',
    charges: 'Заряды',
    chargesHelp: 'Заряды доступны, только когда общее количество предмета равно 1.',
    chargesMax: 'макс',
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
    upgrade: 'Улучшить',
    weight: 'Вес',
    load: 'Носимый вес',
    light: 'Лёгких предметов',
    details: 'О предмете',
    consume: 'Использовать предмет',
    bonusEffect: 'Применить бонус предмета',
    send: 'Передать в кампанию',
    campaign: 'Кампания',
    amount: 'Количество'
  },
  es: {
    add: 'Añadir objetos',
    back: 'Volver',
    catalogEmpty: 'No hay objetos coincidentes.',
    charges: 'Cargas',
    chargesHelp: 'Las cargas solo están disponibles cuando la cantidad total del objeto es 1.',
    chargesMax: 'máx',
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
    upgrade: 'Mejorar',
    weight: 'Peso',
    load: 'Peso transportado',
    light: 'Objetos ligeros',
    details: 'Detalles del objeto',
    consume: 'Usar objeto',
    bonusEffect: 'Aplicar bonificación del objeto',
    send: 'Enviar a la campaña',
    campaign: 'Campaña',
    amount: 'Cantidad'
  }
};

const CARRIED_STATES = ['hands', 'equipment', 'backpack'];
const DEFAULT_STATES = [...CARRIED_STATES, 'storage'];
const ICONS = { hidden: Storage, shared: Storage, hands: Hands, equipment: Body, backpack: Backpack, storage: Storage };
const GROUP_ICONS = {
  melee: Melee, secondary: MeleeSmall, ranged: Range, magic: Staff, armor: Body, shield: Shield, consumable: Drink, recipe: Spell, upgrade: Upgrade, item: Torch
};

export const Equipment = (props) => {
  const [equipment, setEquipment] = createSignal(undefined);
  const [campaigns, setCampaigns] = createSignal([]);
  const [detailItem, setDetailItem] = createSignal();
  const [transfer, setTransfer] = createSignal();
  const [receiver, setReceiver] = createSignal();
  const [amount, setAmount] = createSignal(1);
  const [actionPending, setActionPending] = createSignal(false);
  const [notice, setNotice] = createSignal();
  const [availableItems, setAvailableItems] = createSignal(undefined);

  const [catalogOpen, setCatalogOpen] = createSignal(false);
  const [activeGroupId, setActiveGroupId] = createSignal();
  const [editingItem, setEditingItem] = createSignal();
  const [upgradingItem, setUpgradingItem] = createSignal();
  const [upgradingState, setUpgradingState] = createSignal();

  const [search, setSearch] = createSignal('');
  const [editForm, setEditForm] = createStore({ states: {}, notes: '', charges: 0 });
  
  const { Sheet, openSheet, closeSheet } = createSheet();
  const { Sheet: UpgradeSheet, openSheet: openUpgradeSheet, closeSheet: closeUpgradeSheet } = createSheet();
  const { Sheet: DetailSheet, openSheet: openDetails } = createSheet();
  const { Sheet: TransferSheet, openSheet: openTransfer, closeSheet: closeTransfer } = createSheet();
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

    const sortCallback = (a, b) => a.name.localeCompare(b.name);

    Promise.all([
      fetchEquipmentRequest(appState.accessToken, character().provider, kind(), character().id),
      props.catalogDisabled
        ? Promise.resolve({ items: [] })
        : fetchAvailableItemsRequest(appState.accessToken, character().provider)
    ]).then(
      ([characterItemsData, itemsData]) => { // eslint-disable-line solid/reactivity
        batch(() => {
          if (characterItemsData.items) setEquipment(characterItemsData.items);
          setCampaigns(characterItemsData.character_campaigns || []);
          if (itemsData.items) setAvailableItems(itemsData.items.sort(props.sortCallback || sortCallback));
        });
      }
    );
  });

  const reloadCharacterItems = async () => {
    const result = await fetchEquipmentRequest(appState.accessToken, character().provider, kind(), character().id);
    performResponse(
      result,
      function() {
        batch(() => {
          setEquipment(result.items);
          setCampaigns(result.character_campaigns || []);
        });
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

  const sortedEquipment = createMemo(() => {
    const language = locale().split('-')[0];
    return (equipment() || []).slice().sort((a, b) => a.name.localeCompare(b.name, language) || a.id.localeCompare(b.id));
  });
  const itemsInState = (state) => sortedEquipment().filter((item) => Number(item.states?.[state] || 0) > 0);

  const pathfinder = () => character().provider === 'pathfinder2';
  const carried = createMemo(() => {
    const bulk = pathfinder();
    return (equipment() || []).reduce((total, item) => {
      const quantity = CARRIED_STATES.reduce((sum, state) => sum + Number(item.states?.[state] || 0), 0);
      if (bulk && isLightBulk(item.data)) total.light += quantity;
      else total.weight += quantity * (Number(item.data?.weight) || 0);
      return total;
    }, { weight: 0, light: 0 });
  });
  const campaignOptions = createMemo(() => Object.fromEntries(campaigns().map(({ id, name }) => [id, name])));

  const showDetails = (item) => {
    setDetailItem(item);
    openDetails();
  };

  const startTransfer = (item, state) => {
    batch(() => {
      setTransfer({ item, state });
      setReceiver(campaigns().length === 1 ? campaigns()[0].id : undefined);
      setAmount(1);
    });
    openTransfer();
  };

  const sendItem = async () => {
    if (actionPending() || !receiver() || !transfer()) return;
    const { item, state } = transfer();
    if (amount() < 1 || amount() > Number(item.states[state])) return;

    setActionPending(true);
    try {
      const result = await sendEquipmentItemRequest(appState.accessToken, character().provider, receiver(), item.id, {
        state, amount: amount(), character_id: character().id, for_campaign: false
      });
      if (result.result === 'ok') {
        closeTransfer();
        await reloadCharacterItems();
        props.onReloadCharacter?.(item.kind, true);
      }
    } finally {
      setActionPending(false);
    }
  };

  const canConsume = (item) => ['consumables', 'potion'].includes(item.kind) && item.info?.consume?.length;

  const consumeItem = async (item, state, useBonus = false) => {
    if (actionPending()) return;

    setActionPending(true);
    try {
      const result = await consumeEquipmentItemRequest(appState.accessToken, character().provider, character().id, item, state, useBonus);
      if (result.result) {
        setNotice(result.result === 'ok' ? undefined : result.result);
        await reloadCharacterItems();
        props.onReloadCharacter?.(item.kind, true);
      }
    } finally {
      setActionPending(false);
    }
  };

  const startEditing = (item) => batch(() => {
    setEditingItem(item);
    setEditForm({ states: { ...item.states }, notes: item.notes || '', charges: item.charges ?? 0 });
    openSheet();
  });

  const editingAmount = () => Object.values(editForm.states).reduce((sum, value) => sum + Number(value || 0), 0);
  const chargesLabel = () => editingItem()?.charges_max === null || editingItem()?.charges_max === undefined
    ? i18n().charges
    : `${i18n().charges} (${i18n().chargesMax}: ${editingItem().charges_max})`;

  const startUpgrade = (item, state) => batch(() => {
    setUpgradingItem(item);
    setUpgradingState(state);
    openUpgradeSheet();
  });

  const completeUpgrade = async (itemKind) => {
    closeUpgradeSheet();
    batch(() => {
      setUpgradingItem();
      setUpgradingState();
    });
    await reloadCharacterItems();
    await props.onReloadCharacter?.(itemKind, true);
  };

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

    const item = editingItem();
    const payload = { states: editForm.states, notes: editForm.notes };
    if (!props.forCampaign) {
      payload.charges = editingAmount() === 1 ? Math.max(0, Number.parseInt(editForm.charges, 10) || 0) : null;
    }

    const result = await updateEquipmentItemRequest(
      appState.accessToken, character().provider, kind(), character().id, item.id,
      payload
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        closeSheet();
        setEditingItem();
        props.onReloadCharacter?.(item.kind);
        reloadCharacterItems();
      }
    );
  };

  const removeItem = async () => {
    if (!editingItem() || loading()) return;

    const item = editingItem();
    const result = props.forCampaign && !character().own && Number(item.states?.hidden) > 0
      ? await updateEquipmentItemRequest(
        appState.accessToken, character().provider, kind(), character().id, item.id,
        { states: { ...item.states, shared: 0 }, notes: item.notes || '' }
      )
      : await removeEquipmentItemRequest(appState.accessToken, character().provider, kind(), character().id, item.id);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        closeSheet();
        setEditingItem();
        props.onReloadCharacter?.(item.kind);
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
      <Show when={notice()}><p class="equipment-notice" role="status">{notice()}</p></Show>
      {props.middle}
      <Show when={catalogOpen()}>
        {props.catalogMiddle}
      </Show>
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
                          <Show when={props.withWeight && item.data?.weight !== undefined}><span>{i18n().weight}: {itemWeight(item.data, pathfinder(), i18n())}</span></Show>
                          <Show when={props.withPrice && itemPrice(item, character().provider, locale())} keyed>
                            {(price) => <span>{i18n().price}: {price}</span>}
                          </Show>
                          <Button size="small" variant="secondary" title={i18n().details} aria-label={i18n().details} onClick={() => showDetails(item)}>ⓘ</Button>
                          {props.catalogActions?.(item, reloadCharacterItems)}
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
          <Show when={!props.catalogDisabled && availableItems()}>
            <Button class="responsive-action" onClick={() => setCatalogOpen(true)}>{i18n().add}</Button>
          </Show>
          <Show when={!props.forCampaign && props.withWeight && character().load != null}>
            <p class="equipment-load">
              {i18n().load}: {Number((carried().weight + Math.floor(carried().light / 10)).toFixed(2))} / {character().load}
              <Show when={pathfinder()}> · {i18n().light}: {carried().light}</Show>
            </p>
          </Show>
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
                              <Show when={item.charges !== null && item.charges !== undefined}>
                                <small>
                                  {i18n().charges}: {item.charges}
                                  <Show when={item.charges_max !== null && item.charges_max !== undefined}> / {item.charges_max}</Show>
                                </small>
                              </Show>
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
                              <button type="button" class="equipment-quick-action" title={i18n().details} aria-label={i18n().details} onClick={() => showDetails(item)}>ⓘ</button>
                              <Show when={!props.forCampaign && canConsume(item)}>
                                <button type="button" class="equipment-quick-action" title={i18n().consume} aria-label={i18n().consume} disabled={actionPending()} onClick={() => consumeItem(item, state)}>
                                  <Drink size={20} />
                                </button>
                              </Show>
                              <Show when={!props.forCampaign && item.kind === 'consumables' && item.bonuses?.length > 0}>
                                <button
                                  type="button"
                                  class="equipment-quick-action"
                                  title={i18n().bonusEffect}
                                  aria-label={i18n().bonusEffect}
                                  disabled={actionPending()}
                                  onClick={() => consumeItem(item, state, true)}
                                >
                                  <Drink size={20} />
                                </button>
                              </Show>
                              <Show when={!props.forCampaign && campaigns().length > 0}>
                                <button type="button" class="equipment-quick-action" title={i18n().send} aria-label={i18n().send} onClick={() => startTransfer(item, state)}>
                                  <Campaigns width={20} height={20} />
                                </button>
                              </Show>
                              <Show when={props.upgradable && !props.forCampaign}>
                                <button
                                  type="button"
                                  class="equipment-quick-action"
                                  disabled={loading()}
                                  title={i18n().upgrade}
                                  aria-label={`${i18n().upgrade}: ${item.name}`}
                                  onClick={() => startUpgrade(item, state)}
                                >
                                  <Upgrade size={20} />
                                </button>
                              </Show>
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
                <Show when={!props.forCampaign}>
                  <div>
                    <Input
                      type="number"
                      min="0"
                      max={editingItem()?.charges_max ?? undefined}
                      disabled={editingAmount() !== 1}
                      label={chargesLabel()}
                      value={editForm.charges}
                      onInput={(value) => setEditForm('charges', value)}
                    />
                    <p class="equipment-charges-help">{i18n().chargesHelp}</p>
                  </div>
                </Show>
                <TextArea rows="3" label={i18n().notes} value={editForm.notes} onInput={(value) => setEditForm('notes', value)} />
                <div class="form-actions form-actions-split">
                  <Button variant="danger" disabled={loading()} onClick={removeItem}>{i18n().delete}</Button>
                  <Button disabled={loading()} onClick={saveItem}>{i18n().save}</Button>
                </div>
              </div>
            </Show>
          </Sheet>
          <UpgradeSheet
            title={`${i18n().upgrade}: ${upgradingItem()?.name || ''}`}
            closeLabel={i18n().back}
          >
            <Show when={upgradingItem()}>
              <ItemUpgrade
                character={character()}
                equipment={equipment()}
                extraComponent={props.upgradeComponent}
                item={upgradingItem()}
                mapping={props.mapping}
                state={upgradingState()}
                onComplete={() => completeUpgrade(upgradingItem().kind)}
              />
            </Show>
          </UpgradeSheet>
        </Show>
      </Show>
      <DetailSheet title={detailItem()?.name} closeLabel={i18n().back}>
        <Show when={detailItem()} keyed>
          {(item) => <ItemDetails item={item} provider={character().provider} skills={character().skills} />}
        </Show>
      </DetailSheet>
      <TransferSheet title={i18n().send} closeLabel={i18n().back}>
        <Show when={transfer()}>
          <div class="equipment-sheet-content">
            <strong>{transfer().item.name}</strong>
            <Select label={i18n().campaign} options={campaignOptions()} value={receiver()} onChange={setReceiver} />
            <Input type="number" min="1" max={transfer().item.states[transfer().state]} label={i18n().amount} value={amount()} onInput={(value) => setAmount(Number.parseInt(value, 10) || 0)} />
            <Button disabled={actionPending() || !receiver() || amount() < 1 || amount() > transfer().item.states[transfer().state]} onClick={sendItem}>{i18n().send}</Button>
          </div>
        </Show>
      </TransferSheet>
      {props.bottom}
    </section>
  );
};
