import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    meleeStrength: 'Melee STR weapons',
    meleeDexterity: 'Melee DEX weapons',
    rangedStrength: 'Ranged STR weapons',
    rangedDexterity: 'Ranged DEX weapons',
    clothArmor: 'Cloth armor',
    leatherArmor: 'Leather armor',
    mailArmor: 'Mail armor',
    plateArmor: 'Plate armor',
    shields: 'Shields',
    items: 'Items',
    consumables: 'Consumables'
  },
  ru: {
    meleeStrength: 'Ближнее СИЛ оружие',
    meleeDexterity: 'Ближнее ЛОВ оружие',
    rangedStrength: 'Дистанционное СИЛ оружие',
    rangedDexterity: 'Дистанционное ЛОВ оружие',
    clothArmor: 'Тканевые доспехи',
    leatherArmor: 'Кожаные доспехи',
    mailArmor: 'Кольчуги',
    plateArmor: 'Латы',
    shields: 'Щиты',
    items: 'Предметы',
    consumables: 'Расходники'
  },
  es: {
    meleeStrength: 'Armas cuerpo a cuerpo de FUE',
    meleeDexterity: 'Armas cuerpo a cuerpo de DES',
    rangedStrength: 'Armas a distancia de FUE',
    rangedDexterity: 'Armas a distancia de DES',
    clothArmor: 'Armaduras de tela',
    leatherArmor: 'Armaduras de cuero',
    mailArmor: 'Armaduras de malla',
    plateArmor: 'Armaduras de placas',
    shields: 'Escudos',
    items: 'Objetos',
    consumables: 'Consumibles'
  }
};

export const NimbleEquipment = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const filters = createMemo(() => [
    { id: 'melee-str', icon: 'melee', label: 'STR', title: i18n().meleeStrength, callback: (item) => item.kind === 'weapon' && [item.info?.weapon_skill, item.info?.alternative_weapon_skill].includes('str') && item.info?.type === 'melee' },
    { id: 'melee-dex', icon: 'melee', label: 'DEX', title: i18n().meleeDexterity, callback: (item) => item.kind === 'weapon' && [item.info?.weapon_skill, item.info?.alternative_weapon_skill].includes('dex') && item.info?.type === 'melee' },
    { id: 'ranged-str', icon: 'ranged', label: 'STR', title: i18n().rangedStrength, callback: (item) => item.kind === 'weapon' && item.info?.weapon_skill === 'str' && item.info?.type === 'range' },
    { id: 'ranged-dex', icon: 'ranged', label: 'DEX', title: i18n().rangedDexterity, callback: (item) => item.kind === 'weapon' && item.info?.weapon_skill === 'dex' && item.info?.type === 'range' },
    { id: 'cloth', icon: 'armor', label: 'T1', title: i18n().clothArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'cloth' },
    { id: 'leather', icon: 'armor', label: 'T2', title: i18n().leatherArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'leather' },
    { id: 'mail', icon: 'armor', label: 'T3', title: i18n().mailArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'mail' },
    { id: 'plate', icon: 'armor', label: 'T4', title: i18n().plateArmor, callback: (item) => item.kind === 'armor' && item.info?.armor_skill === 'plate' },
    { id: 'shields', icon: 'shield', title: i18n().shields, callback: (item) => item.kind === 'shield' },
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' },
    { id: 'consumables', icon: 'consumable', title: i18n().consumables, callback: (item) => item.kind === 'consumables' }
  ]);

  return <Equipment {...props} currency="single" withPrice withWeight upgradable itemFilters={filters()} />;
};
