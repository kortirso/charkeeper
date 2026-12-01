import { createMemo } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    items: 'Items',
    weapons: 'Weapons'
  },
  ru: {
    items: 'Предметы',
    weapons: 'Оружие'
  },
  es: {
    items: 'Objetos',
    weapons: 'Armas'
  }
};

export const Cthulhu7Equipment = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const filters = createMemo(() => [
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' },
    { id: 'weapons', icon: 'melee', title: i18n().weapons, callback: (item) => item.kind === 'weapon' }
  ]);

  return <Equipment {...props} withPrice withWeight itemFilters={filters()} />;
};
