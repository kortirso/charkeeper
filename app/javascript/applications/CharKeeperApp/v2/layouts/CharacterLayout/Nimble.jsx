import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import { Character, NimbleEquipment, NimbleGeneral, NimbleLanguages, NimbleLeveling, NimbleResources, NimbleSpells } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    spells: 'Spells',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    spells: 'Заклинания',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    spells: 'Conjuros',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    notes: 'Notas'
  }
};

const MAPPING = {
  en: {
    armor: 'Defense',
    dex: 'Dexterity',
    'dex-melee': 'Dex melee attacks',
    'dex-range': 'Dex ranged attacks',
    hit_die_max: 'Hit dice',
    initiative: 'Initiative',
    int: 'Intelligence',
    shield: 'Shield',
    skills: 'Skills',
    speed: 'Speed',
    str: 'Strength',
    'str-melee': 'Str melee attacks',
    'str-range': 'Str ranged attacks',
    wil: 'Will',
    wounds_max: 'Wounds'
  },
  ru: {
    armor: 'Защита',
    dex: 'Ловкость',
    'dex-melee': 'Атаки Ловкостью в ближнем бою',
    'dex-range': 'Дальние атаки Ловкостью',
    hit_die_max: 'Кости хитов',
    initiative: 'Инициатива',
    int: 'Интеллект',
    shield: 'Щит',
    skills: 'Все умения',
    speed: 'Скорость',
    str: 'Сила',
    'str-melee': 'Атаки Силой в ближнем бою',
    'str-range': 'Дальние атаки Силой',
    wil: 'Воля',
    wounds_max: 'Раны'
  },
  es: {
    armor: 'Defensa',
    dex: 'Destreza',
    'dex-melee': 'Ataques cuerpo a cuerpo con Destreza',
    'dex-range': 'Ataques a distancia con Destreza',
    hit_die_max: 'Dados de golpe',
    initiative: 'Iniciativa',
    int: 'Inteligencia',
    shield: 'Escudo',
    skills: 'Habilidades',
    speed: 'Velocidad',
    str: 'Fuerza',
    'str-melee': 'Ataques cuerpo a cuerpo con Fuerza',
    'str-range': 'Ataques a distancia con Fuerza',
    wil: 'Voluntad',
    wounds_max: 'Heridas'
  }
};

export const Nimble = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: NimbleGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: NimbleResources, config: { maxAdvantage: 10, rangeUnit: 'squares' } } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    {
      id: 'spells',
      label: i18n().spells,
      component: NimbleSpells,
      when: (character) => Boolean(character?.schools?.length)
    },
    { id: 'equipment', label: i18n().equipment, component: NimbleEquipment, props: { mapping: MAPPING } },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['str', 'dex', 'int', 'wil', 'level', 'no_armor']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return (
    <Character
      character={props.character}
      tabs={tabs()}
      levelingComponent={NimbleLeveling}
      settingsComponent={NimbleLanguages}
      onCharacterUpdated={props.onCharacterUpdated}
    />
  );
};
