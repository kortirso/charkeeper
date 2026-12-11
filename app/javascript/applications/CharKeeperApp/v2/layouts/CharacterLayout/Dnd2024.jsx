import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import { Character, Dnd2024Equipment, Dnd2024General, DndResources } from '../../layouts';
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
};

const MAPPING = {
  en: {
    str: 'Strength',
    dex: 'Dexterity',
    con: 'Constitution',
    int: 'Intelligence',
    wis: 'Wisdom',
    cha: 'Charisma',
    'save_dc.str': 'Strength saving throw',
    'save_dc.dex': 'Dexterity saving throw',
    'save_dc.con': 'Constitution saving throw',
    'save_dc.int': 'Intelligence saving throw',
    'save_dc.wis': 'Wisdom saving throw',
    'save_dc.cha': 'Charisma saving throw',
    armor_class: 'Armor Class',
    initiative: 'Initiative',
    speed: 'Speed',
    'speeds.swim': 'Swim speed',
    'speeds.flight': 'Flight speed',
    'speeds.climb': 'Climb speed',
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
    spell_save_dc: 'Spell DC',
    spell_attack_bonus: 'Spell attack'
  },
  ru: {
    str: 'Сила',
    dex: 'Ловкость',
    con: 'Телосложение',
    int: 'Интеллект',
    wis: 'Мудрость',
    cha: 'Харизма',
    'save_dc.str': 'Спасбросок Силы',
    'save_dc.dex': 'Спасбросок Ловкости',
    'save_dc.con': 'Спасбросок Телосложения',
    'save_dc.int': 'Спасбросок Интеллекта',
    'save_dc.wis': 'Спасбросок Мудрости',
    'save_dc.cha': 'Спасбросок Харизмы',
    armor_class: 'Класс брони',
    initiative: 'Инициатива',
    speed: 'Скорость',
    'speeds.swim': 'Скорость плавания',
    'speeds.flight': 'Скорость полёта',
    'speeds.climb': 'Скорость лазания',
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
    spell_save_dc: 'УС заклинаний',
    spell_attack_bonus: 'Атаки заклинаниями'
  },
  es: {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
    'save_dc.str': 'Salvación de Fuerza',
    'save_dc.dex': 'Salvación de Destreza',
    'save_dc.con': 'Salvación de Constitución',
    'save_dc.int': 'Salvación de Inteligencia',
    'save_dc.wis': 'Salvación de Sabiduría',
    'save_dc.cha': 'Salvación de Carisma',
    armor_class: 'Clase de armadura',
    initiative: 'Iniciativa',
    speed: 'Velocidad',
    'speeds.swim': 'Velocidad de nado',
    'speeds.flight': 'Velocidad de vuelo',
    'speeds.climb': 'Velocidad de trepar',
    attack: 'Ataque',
    unarmed_attacks: 'Ataques desarmados',
    melee_attacks: 'Ataques cuerpo a cuerpo',
    thrown_attacks: 'Ataques con armas arrojadizas',
    range_attacks: 'Ataques a distancia',
    damage: 'Daño',
    unarmed_damage: 'Daño sin armas',
    melee_damage: 'Daño cuerpo a cuerpo',
    thrown_damage: 'Daño con armas arrojadizas',
    range_damage: 'Daño a distancia',
    spell_save_dc: 'CD de conjuro',
    spell_attack_bonus: 'Ataque de conjuro'
  }
};

export const Dnd2024 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Dnd2024General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: DndResources, config: { rangeUnit: 'feet' } } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'equipment', label: i18n().equipment, component: Dnd2024Equipment, props: { mapping: MAPPING } },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['str', 'dex', 'con', 'int', 'wis', 'cha', 'proficiency_bonus', 'level', 'no_body_armor', 'no_armor', 'paladin_level']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
