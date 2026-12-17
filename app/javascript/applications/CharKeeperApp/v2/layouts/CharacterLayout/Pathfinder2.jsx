import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import { Character, Pathfinder2General, Pathfinder2Equipment, Pathfinder2Resources, Pathfinder2Leveling } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    notes: 'Notas'
  }
}

const MAPPING = {
  en: {
    str: 'Strength',
    dex: 'Dexterity',
    con: 'Constitution',
    int: 'Intelligence',
    wis: 'Wisdom',
    cha: 'Charisma',
    'saving_throws_value.fortitude': 'Fortitude',
    'saving_throws_value.reflex': 'Reflex',
    'saving_throws_value.will': 'Will',
    armor_class: 'Armor Class',
    perception: 'Perception',
    speed: 'Speed',
    'speeds.swim': 'Swim speed',
    'speeds.fly': 'Fly speed',
    'speeds.climb': 'Climb speed',
    'speeds.burrow': 'Burrow speed',
    attack: 'Attack',
    unarmed_attacks: 'Unarmed attacks',
    melee_attacks: 'Melee attacks',
    thrown_attacks: 'Thrown attacks',
    range_attacks: 'Range attacks',
    damage: 'Damage',
    unarmed_damage: 'Unarmed damage',
    melee_damage: 'Melee damage',
    thrown_damage: 'Thrown damage',
    range_damage: 'Range damage',
    'health.max': 'Health'
  },
  ru: {
    str: 'Сила',
    dex: 'Ловкость',
    con: 'Выносливость',
    int: 'Интеллект',
    wis: 'Мудрость',
    cha: 'Харизма',
    'saving_throws_value.fortitude': 'Стойкость',
    'saving_throws_value.reflex': 'Реакция',
    'saving_throws_value.will': 'Воля',
    armor_class: 'Класс брони',
    perception: 'Восприятие',
    speed: 'Скорость',
    'speeds.swim': 'Скорость плавания',
    'speeds.fly': 'Скорость полёта',
    'speeds.climb': 'Скорость лазания',
    'speeds.burrow': 'Скорость рытья',
    attack: 'Атака',
    unarmed_attacks: 'Безоружные атаки',
    melee_attacks: 'Рукопашные атаки',
    thrown_attacks: 'Метательные атаки',
    range_attacks: 'Дистанционные атаки',
    damage: 'Урон',
    unarmed_damage: 'Безоружный урон',
    melee_damage: 'Рукопашный урон',
    thrown_damage: 'Метательный урон',
    range_damage: 'Дистанционный урон',
    'health.max': 'Здоровье'
  },
  es: {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
    'saving_throws_value.fortitude': 'Fortaleza',
    'saving_throws_value.reflex': 'Reflejos',
    'saving_throws_value.will': 'Voluntad',
    armor_class: 'Clase de armadura',
    perception: 'Percepción',
    speed: 'Velocidad',
    'speeds.swim': 'Velocidad de nado',
    'speeds.fly': 'Velocidad de vuelo',
    'speeds.climb': 'Velocidad de trepar',
    'speeds.burrow': 'Velocidad de excavar',
    attack: 'Ataque',
    unarmed_attacks: 'Ataques desarmados',
    melee_attacks: 'Ataques cuerpo a cuerpo',
    thrown_attacks: 'Ataques con arma arrojadiza',
    range_attacks: 'Ataques a distancia',
    damage: 'Daño',
    unarmed_damage: 'Daño sin armas',
    melee_damage: 'Daño cuerpo a cuerpo',
    thrown_damage: 'Daño con arma arrojadiza',
    range_damage: 'Daño a distancia',
    'health.max': 'Salud'
  }
};

export const Pathfinder2 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Pathfinder2General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: Pathfinder2Resources, config: { rangeUnit: 'feet' } } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'equipment', label: i18n().equipment, component: Pathfinder2Equipment, props: { mapping: MAPPING } },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['str', 'dex', 'con', 'int', 'wis', 'cha', 'level', 'no_body_armor', 'no_armor']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return (
    <Character
      character={props.character}
      tabs={tabs()}
      levelingComponent={Pathfinder2Leveling}
      onCharacterUpdated={props.onCharacterUpdated}
    />
  );
}
