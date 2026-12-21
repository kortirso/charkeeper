import { createMemo, createSignal } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import { DaggerheartItemUpgradeFields } from './ItemUpgradeFields';
import { DaggerheartLootTable } from './LootTable';

const TRANSLATION = {
  en: {
    primaryWeapon: 'Primary weapons',
    primaryWeaponMagic: 'Magic primary weapons',
    secondaryWeapon: 'Secondary weapons',
    armor: 'Armor',
    items: 'Items',
    consumables: 'Consumables',
    recipes: 'Recipes',
    upgrades: 'Upgrades'
  },
  ru: {
    primaryWeapon: 'Основное оружие',
    primaryWeaponMagic: 'Магическое основное оружие',
    secondaryWeapon: 'Дополнительное оружие',
    armor: 'Броня',
    items: 'Предметы',
    consumables: 'Расходники',
    recipes: 'Рецепты',
    upgrades: 'Улучшения'
  },
  es: {
    primaryWeapon: 'Armas principales',
    primaryWeaponMagic: 'Armas principales mágicas',
    secondaryWeapon: 'Armas secundarias',
    armor: 'Armadura',
    items: 'Objetos',
    consumables: 'Consumibles',
    recipes: 'Recetas',
    upgrades: 'Mejoras'
  }
};
const TIERS = [1, 2, 3, 4];
const KINDS_FOR_RELOAD_CHARACTER = ['primary weapon', 'secondary weapon', 'armor'];

export const DaggerheartEquipment = (props) => {
  const [reloadToken, setReloadToken] = createSignal(0);
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const filters = createMemo(() => [
    ...TIERS.flatMap((tier) => [
      {
        id: `primary-weapon-t${tier}`, icon: 'melee', label: `T${tier}`, title: `${i18n().primaryWeapon} T${tier}`,
        callback: (item) => item.kind === 'primary weapon' && Number(item.info?.tier) === tier && item.info?.damage_type === 'physical'
      },
      {
        id: `primary-weapon-magic-t${tier}`, icon: 'magic', label: `T${tier}`, title: `${i18n().primaryWeaponMagic} T${tier}`,
        callback: (item) => item.kind === 'primary weapon' && Number(item.info?.tier) === tier && item.info?.damage_type === 'magic'
      }
    ]),
    ...TIERS.map((tier) => ({
      id: `secondary-weapon-t${tier}`, icon: 'secondary', label: `T${tier}`, title: `${i18n().secondaryWeapon} T${tier}`,
      callback: (item) => item.kind === 'secondary weapon' && Number(item.info?.tier) === tier
    })),
    ...TIERS.map((tier) => ({
      id: `armor-t${tier}`, icon: 'armor', label: `T${tier}`, title: `${i18n().armor} T${tier}`,
      callback: (item) => item.kind === 'armor' && Number(item.info?.tier) === tier
    })),
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' },
    { id: 'consumables', icon: 'consumable', title: i18n().consumables, callback: (item) => item.kind === 'consumables' },
    { id: 'recipes', icon: 'recipe', title: i18n().recipes, callback: (item) => item.kind === 'recipe' },
    { id: 'upgrades', icon: 'upgrade', title: i18n().upgrades, callback: (item) => item.kind === 'upgrade' }
  ]);

  const reloadCharacter = (kind, force = false) => {
    if (force || KINDS_FOR_RELOAD_CHARACTER.includes(kind)) props.onReloadCharacter();
  }

  return (
    <Equipment
      {...props}
      currency="daggerheart"
      withPrice
      middle={<DaggerheartLootTable character={props.character} onItemAdded={() => setReloadToken((value) => value + 1)} />}
      itemFilters={filters()}
      reloadToken={reloadToken()}
      upgradable
      upgradeComponent={DaggerheartItemUpgradeFields}
      onReloadCharacter={reloadCharacter}
    />
  );
};
