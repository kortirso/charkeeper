import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    meleeWeapons: 'Melee weapons',
    smallGuns: 'Small guns',
    bigGuns: 'Big guns',
    energyWeapons: 'Energy weapons',
    unarmed: 'Unarmed',
    throwing: 'Throwing weapons',
    explosives: 'Explosives',
    athletics: 'Athletics'
  },
  ru: {
    meleeWeapons: 'Оружие ближнего боя',
    smallGuns: 'Стрелковое оружие',
    bigGuns: 'Тяжёлое оружие',
    energyWeapons: 'Энергооружие',
    unarmed: 'Рукопашное оружие',
    throwing: 'Метательное оружие',
    explosives: 'Взрывчатка',
    athletics: 'Атлетичное'
  },
  es: {
    meleeWeapons: 'Armas cuerpo a cuerpo',
    smallGuns: 'Armas pequeñas',
    bigGuns: 'Armas grandes',
    energyWeapons: 'Armas de energía',
    unarmed: 'Desarmado',
    throwing: 'Armas arrojadizas',
    explosives: 'Explosivos',
    athletics: 'Atletismo'
  }
};

export const FalloutEquipment = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const filters = createMemo(() => [
    { id: 'melee-weapons', icon: 'melee', title: i18n().meleeWeapons, callback: (item) => item.kind?.includes('melee_weapons') },
    { id: 'small-guns', icon: 'ranged', title: i18n().smallGuns, callback: (item) => item.kind?.includes('small_guns') },
    { id: 'big-guns', icon: 'ranged', title: i18n().bigGuns, callback: (item) => item.kind?.includes('big_guns') },
    { id: 'energy-weapons', icon: 'magic', title: i18n().energyWeapons, callback: (item) => item.kind?.includes('energy_weapon') },
    { id: 'unarmed', icon: 'melee', title: i18n().unarmed, callback: (item) => item.kind?.includes('unarmed') },
    { id: 'throwing', icon: 'ranged', title: i18n().throwing, callback: (item) => item.kind?.includes('throwing') },
    { id: 'explosives', icon: 'consumable', title: i18n().explosives, callback: (item) => item.kind?.includes('explosive') },
    { id: 'athletics', icon: 'melee', title: i18n().athletics, callback: (item) => item.kind?.includes('athletics') }
  ]);

  return <Equipment {...props} withPrice withWeight itemFilters={filters()} />;
};
