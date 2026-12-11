import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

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
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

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

  return <Equipment {...props} currency="dnd" withPrice withWeight upgradable itemFilters={filters()} onReloadCharacter={reloadCharacter} />;
};
