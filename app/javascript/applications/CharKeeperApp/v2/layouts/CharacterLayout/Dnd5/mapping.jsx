import config from '../../../data/dnd2024.json';
import { localize } from '../../../helpers';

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

export const dndMapping = (locale) => {
  if (locale !== 'ru-AG') return MAPPING;

  const constitution = localize(config.abilities.con.name, locale);
  return {
    ...MAPPING,
    ru: {
      ...MAPPING.ru,
      con: constitution,
      'save_dc.con': 'Спасбросок Выносливости'
    }
  };
};
