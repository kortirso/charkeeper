import { createMemo, For } from 'solid-js';

import { Equipment } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    weapons: 'Weapons',
    armor: 'Armor',
    shields: 'Shields',
    focus: 'Focuses',
    supplies: 'Adventuring supplies',
    costs: 'Custom equipment · property points',
    melee: 'Melee',
    ranged: 'Ranged',
    rules: 'Light armor, shields and weapons have 2 points, heavy armor 3 and focuses 1. Guard and Protective can each be taken twice on armor or shields. Amplify, Channeling, Long-Ranged and Vicious can each be taken twice on a focus. Provoking requires Two-Handed.',
    weaponRules: 'Multi-Faceted can repeat. Thrown and Returning require Toss. Unwieldy requires Reach. Versatile excludes Two-Handed. Ranged weapons start with Ammo and Two-Handed. Spend 1 point to remove Two-Handed.'
  },
  ru: {
    weapons: 'Оружие',
    armor: 'Броня',
    shields: 'Щиты',
    focus: 'Фокусы',
    supplies: 'Припасы',
    costs: 'Снаряжение на заказ · стоимость свойств',
    melee: 'Ближний бой',
    ranged: 'Дальний бой',
    rules: 'Лёгкая броня, щит и оружие дают 2 очка, тяжёлая броня 3, фокус 1. На броне и щите каждый бонус к ТЗ и ПЗ можно взять дважды. На фокусе дважды доступны усиления магического эффекта, проверки, дальности и атаки. Провокация требует двуручного фокуса.',
    weaponRules: 'Многосторонность можно брать повторно. Для метания и возврата нужно бросковое оружие, для громоздкости нужна увеличенная досягаемость. Универсальное оружие не может быть двуручным. Дальнобойное оружие изначально двуручное и требует боеприпасов. За 1 очко его можно сделать одноручным.'
  },
  es: {
    weapons: 'Armas',
    armor: 'Armadura',
    shields: 'Escudos',
    focus: 'Focos',
    supplies: 'Suministros',
    costs: 'Equipo personalizado · puntos de propiedades',
    melee: 'Cuerpo a cuerpo',
    ranged: 'A distancia',
    rules: 'Armadura ligera, escudos y armas tienen 2 puntos, armadura pesada 3 y focos 1. En armaduras y escudos se puede elegir cada defensa dos veces. En focos se pueden duplicar Amplificar, Canalización, Largo alcance y Ataque de conjuro mejorado. Provocador requiere dos manos.',
    weaponRules: 'Polifacética se puede repetir. Arrojadiza y Retornante requieren Lanzable. Aparatosa requiere alcance ampliado. Versátil excluye dos manos. Las armas a distancia empiezan con munición y dos manos. Pasar a una mano cuesta 1 punto.'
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

  const costs = (
    <details class="dc20-option-group">
      <summary>{i18n().costs}</summary>
      <div class="dc20-option-group-content">
        <p>{i18n().rules}</p>
        <p>{i18n().weaponRules}</p>
        <For each={Object.entries(config.itemPropertyCosts)}>
          {([group, properties]) =>
            <div class="dc20-panel">
              <strong>{i18n()[group]}</strong>
              <div class="combat-tags">
                <For each={Object.entries(properties)}>
                  {([slug, cost]) =>
                    <span class="combat-modifier">{localize(config.itemTraits[slug].name, locale())} · {cost}</span>
                  }
                </For>
              </div>
            </div>
          }
        </For>
      </div>
    </details>
  );

  return <Equipment {...props} currency="gold" withPrice upgradable itemFilters={filters()} catalogMiddle={costs} />;
};
