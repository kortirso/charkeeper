import { createMemo, createResource, createSignal, Show } from 'solid-js';

import { Craft, Spell } from '../../../assets';
import { createSheet, Equipment } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { addFormula, fetchFormulas } from './api';
import { CRAFT_TRANSLATION, Pathfinder2Crafting } from './Crafting';

const TRANSLATION = {
  en: {
    simpleMelee: 'Simple melee weapons',
    martialMelee: 'Martial melee weapons',
    advancedMelee: 'Advanced melee weapons',
    simpleRange: 'Simple ranged weapons',
    martialRange: 'Martial ranged weapons',
    clothes: 'Clothes',
    lightArmor: 'Light armor',
    mediumArmor: 'Medium armor',
    heavyArmor: 'Heavy armor',
    shields: 'Shields',
    items: 'Items',
    consumables: 'Consumables'
  },
  ru: {
    simpleMelee: 'Простое оружие ближнего боя',
    martialMelee: 'Особое оружие ближнего боя',
    advancedMelee: 'Экзотическое оружие ближнего боя',
    simpleRange: 'Простое дистанционное оружие',
    martialRange: 'Особое дистанционное оружие',
    clothes: 'Одежда',
    lightArmor: 'Лёгкая броня',
    mediumArmor: 'Средняя броня',
    heavyArmor: 'Тяжёлая броня',
    shields: 'Щиты',
    items: 'Предметы',
    consumables: 'Расходники'
  },
  es: {
    simpleMelee: 'Armas cuerpo a cuerpo simples',
    martialMelee: 'Armas cuerpo a cuerpo marciales',
    advancedMelee: 'Armas cuerpo a cuerpo avanzadas',
    simpleRange: 'Armas a distancia simples',
    martialRange: 'Armas a distancia marciales',
    clothes: 'Ropa',
    lightArmor: 'Armadura ligera',
    mediumArmor: 'Armadura media',
    heavyArmor: 'Armadura pesada',
    shields: 'Escudos',
    items: 'Objetos',
    consumables: 'Consumibles'
  }
};
const KINDS_FOR_RELOAD_CHARACTER = ['weapon', 'armor', 'shield'];

export const Pathfinder2Equipment = (props) => {
  const [craftItem, setCraftItem] = createSignal();
  const [pending, setPending] = createSignal(false);

  const { Sheet, openSheet, closeSheet } = createSheet();
  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const craftLabels = createMemo(() => localize(CRAFT_TRANSLATION, locale()));
  const canCraft = () => !props.forCampaign && props.character.can_craft;

  const [formulaResponse, { mutate: setFormulas }] = createResource(
    () => canCraft() && props.character.id,
    (id) => fetchFormulas(appState.accessToken, id)
  );

  const known = createMemo(() => new Set(formulaResponse()?.formulas?.map((item) => item.id) || []));

  const filters = createMemo(() => [
    { id: 'simple-melee', icon: 'melee', label: 'T1', title: i18n().simpleMelee, callback: (item) => item.kind === 'weapon' && item.info?.type === 'melee' && item.info?.weapon_skill === 'simple' },
    { id: 'martial-melee', icon: 'melee', label: 'T2', title: i18n().martialMelee, callback: (item) => item.kind === 'weapon' && item.info?.type === 'melee' && item.info?.weapon_skill === 'martial' },
    { id: 'advanced-melee', icon: 'melee', label: 'T3', title: i18n().advancedMelee, callback: (item) => item.kind === 'weapon' && item.info?.type === 'melee' && item.info?.weapon_skill === 'advanced' },
    { id: 'simple-range', icon: 'ranged', label: 'T1', title: i18n().simpleRange, callback: (item) => item.kind === 'weapon' && item.info?.type === 'range' && item.info?.weapon_skill === 'simple' },
    { id: 'martial-range', icon: 'ranged', label: 'T2', title: i18n().martialRange, callback: (item) => item.kind === 'weapon' && item.info?.type === 'range' && item.info?.weapon_skill === 'martial' },
    { id: 'clothes', icon: 'armor', label: 'T1', title: i18n().clothes, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'unarmored' },
    { id: 'light-armor', icon: 'armor', label: 'T2', title: i18n().lightArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'light' },
    { id: 'medium-armor', icon: 'armor', label: 'T3', title: i18n().mediumArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'medium' },
    { id: 'heavy-armor', icon: 'armor', label: 'T4', title: i18n().heavyArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'heavy' },
    { id: 'shields', icon: 'shield', title: i18n().shields, callback: (item) => item.kind === 'shield' },
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' },
    { id: 'consumables', icon: 'consumable', title: i18n().consumables, callback: (item) => item.kind === 'consumables' }
  ]);

  const reloadCharacter = (kind, force = false) => {
    if (force || KINDS_FOR_RELOAD_CHARACTER.includes(kind)) props.onReloadCharacter();
  }

  const learnFormula = async (item) => {
    if (pending() || known().has(item.id)) return;

    setPending(true);
    try {
      const result = await addFormula(appState.accessToken, props.character.id, item.id);
      if (result.formula) setFormulas({ formulas: [...(formulaResponse()?.formulas || []), result.formula] });
    } finally {
      setPending(false);
    }
  };

  const startCraft = (item, reloadItems) => {
    setCraftItem({ item, reloadItems });
    openSheet();
  };

  const completeCrafting = async (kind) => {
    const { reloadItems } = craftItem();
    closeSheet();
    setCraftItem(undefined);
    await reloadItems();
    reloadCharacter(kind);
  };

  return (
    <>
      <Equipment
        {...props}
        currency="dnd"
        withPrice
        withWeight
        upgradable
        itemFilters={filters()}
        onReloadCharacter={reloadCharacter}
        catalogActions={(item, reloadItems) => (
          <Show when={canCraft()}>
            <button type="button" class="equipment-quick-action" title={craftLabels().title} aria-label={craftLabels().title} disabled={formulaResponse.loading} onClick={() => startCraft(item, reloadItems)}>
              <Craft width={18} height={18} />
            </button>
            <button
              type="button"
              class="equipment-quick-action"
              title={known().has(item.id) ? craftLabels().learned : craftLabels().learn}
              aria-label={known().has(item.id) ? craftLabels().learned : craftLabels().learn}
              disabled={formulaResponse.loading || pending() || known().has(item.id)}
              onClick={() => learnFormula(item)}
            >
              <Spell size={18} />
            </button>
          </Show>
        )}
      />
      <Sheet padded title={craftLabels().title} closeLabel={craftLabels().close}>
        <Show when={craftItem()} keyed>
          {(selection) => (
            <Pathfinder2Crafting
              item={selection.item}
              character={props.character}
              hasFormula={known().has(selection.item.id)}
              onComplete={completeCrafting}
            />
          )}
        </Show>
      </Sheet>
    </>
  );
};
