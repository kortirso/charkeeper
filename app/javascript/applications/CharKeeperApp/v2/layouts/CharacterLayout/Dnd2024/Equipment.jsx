import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    items: 'Items',
    weapons: 'Weapons',
    armor: 'Armor',
    consumables: 'Consumables',
    ammunition: 'Ammunition',
    focus: 'Focuses',
    tools: 'Tools',
    music: 'Musical instruments'
  },
  ru: {
    items: 'Предметы',
    weapons: 'Оружие',
    armor: 'Броня',
    consumables: 'Расходники',
    ammunition: 'Боеприпасы',
    focus: 'Фокусы',
    tools: 'Инструменты',
    music: 'Музыкальные инструменты'
  },
  es: {
    items: 'Objetos',
    weapons: 'Armas',
    armor: 'Armadura',
    consumables: 'Consumibles',
    ammunition: 'Munición',
    focus: 'Focos',
    tools: 'Herramientas',
    music: 'Instrumentos musicales'
  }
};

export const Dnd2024Equipment = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const filters = createMemo(() => [
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' },
    { id: 'weapons', icon: 'melee', title: i18n().weapons, callback: (item) => item.kind?.includes('weapon') },
    { id: 'armor', icon: 'armor', title: i18n().armor, callback: (item) => item.kind?.includes('armor') || item.kind?.includes('shield') },
    { id: 'consumables', icon: 'consumable', title: i18n().consumables, callback: (item) => item.kind === 'potion' },
    { id: 'ammunition', icon: 'ranged', title: i18n().ammunition, callback: (item) => item.kind === 'ammo' },
    { id: 'focuses', icon: 'magic', title: i18n().focus, callback: (item) => item.kind === 'focus' },
    { id: 'tools', icon: 'item', title: i18n().tools, callback: (item) => item.kind === 'tools' },
    { id: 'music', icon: 'item', title: i18n().music, callback: (item) => item.kind === 'music' }
  ]);

  return <Equipment {...props} currency="dnd" withPrice withWeight upgradable itemFilters={filters()} />;
};
