import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    weapons: 'Weapons',
    armor: 'Armor',
    shields: 'Shields',
    focus: 'Focuses',
    supplies: 'Adventuring supplies'
  },
  ru: {
    weapons: 'Оружие',
    armor: 'Броня',
    shields: 'Щиты',
    focus: 'Фокусы',
    supplies: 'Припасы'
  },
  es: {
    weapons: 'Armas',
    armor: 'Armadura',
    shields: 'Escudos',
    focus: 'Focos',
    supplies: 'Suministros'
  }
};

export const Dc20Equipment = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const filters = createMemo(() => [
    { id: 'weapons', icon: 'melee', title: i18n().weapons, callback: (item) => item.kind?.includes('weapon') },
    { id: 'armor', icon: 'armor', title: i18n().armor, callback: (item) => item.kind?.includes('armor') },
    { id: 'shields', icon: 'shield', title: i18n().shields, callback: (item) => item.kind?.includes('shield') },
    { id: 'focuses', icon: 'magic', title: i18n().focus, callback: (item) => item.kind === 'focus' },
    { id: 'supplies', icon: 'consumable', title: i18n().supplies, callback: (item) => ['item', 'potion'].includes(item.kind) }
  ]);

  return <Equipment {...props} currency="gold" withPrice upgradable itemFilters={filters()} />;
};
