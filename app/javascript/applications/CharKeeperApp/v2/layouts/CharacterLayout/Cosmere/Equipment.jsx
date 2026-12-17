import { createMemo, createSignal } from 'solid-js';

import { Equipment, Checkbox } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    lightWeapons: 'Light weapons',
    heavyWeapons: 'Heavy weapons',
    armor: 'Armor',
    items: 'Items',
    fabrials: 'Fabrials',
    limits: 'Limit choises by setting'
  },
  ru: {
    lightWeapons: 'Лёгкое оружие',
    heavyWeapons: 'Тяжёлое оружие',
    armor: 'Доспехи',
    items: 'Предметы',
    fabrials: 'Фабриали',
    limits: 'Ограничить выбор рамками сеттинга'
  },
  es: {
    lightWeapons: 'Armas ligeras',
    heavyWeapons: 'Armas pesadas',
    armor: 'Armadura',
    items: 'Objetos',
    fabrials: 'Fabriales',
    limits: 'Limitar opciones por ambientación'
  }
};

export const CosmereEquipment = (props) => {
  const [limit, setLimit] = createSignal(true);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const availableForSetting = (item) => !limit() || !item.info?.only?.length || item.info.only.includes(props.character.setting);

  const filters = createMemo(() => [
    { id: 'light-weapons', icon: 'melee', title: i18n().lightWeapons, callback: (item) => item.kind === 'weapon' && item.info?.weapon_skill === 'light_weaponry' && availableForSetting(item) },
    { id: 'heavy-weapons', icon: 'melee', title: i18n().heavyWeapons, callback: (item) => item.kind === 'weapon' && item.info?.weapon_skill === 'heavy_weaponry' && availableForSetting(item) },
    { id: 'armor', icon: 'armor', title: i18n().armor, callback: (item) => item.kind === 'armor' && availableForSetting(item) },
    { id: 'items', icon: 'item', title: i18n().items, callback: (item) => item.kind === 'item' && availableForSetting(item) },
    { id: 'fabrials', icon: 'magic', title: i18n().fabrials, callback: (item) => item.kind === 'fabrial' }
  ]);

  return (
    <Equipment
      {...props}
      currency="single"
      withPrice
      withWeight
      upgradable
      itemFilters={filters()}
      catalogMiddle={
        <Checkbox
          checked={limit()}
          label={i18n().limits}
          onChange={() => setLimit(!limit())}
        />
      }
    />
  );
}
