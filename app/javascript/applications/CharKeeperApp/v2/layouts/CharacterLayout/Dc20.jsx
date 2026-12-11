import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import { Character, Dc20Equipment, Dc20General, Dc20Resources } from '../../layouts';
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
    mig: 'Might',
    agi: 'Agility',
    int: 'Intelligence',
    cha: 'Charisma',
    'attribute_saves.mig': 'Might save',
    'attribute_saves.agi': 'Agility save',
    'attribute_saves.int': 'Intelligence save',
    'attribute_saves.cha': 'Charisma save',
    pd_base: 'Precision defense',
    ad_base: 'Area defense',
    initiative: 'Initiative',
    'speeds.ground': 'Speed',
    'speeds.swim': 'Swim speed',
    'speeds.climb': 'Climb speed',
    'speeds.flight': 'Flight speed',
    'speeds.glide': 'Glide speed',
    attack: 'Attack',
    damage: 'Damage',
    max_stamina_points: 'Max stamina points',
    max_mana_points: 'Max mana points',
    maneuver_points: 'Maneuver points',
    max_health: 'Health points',
    spells: 'Spells amount'
  },
  ru: {
    mig: 'Мощь',
    agi: 'Ловкость',
    int: 'Интеллект',
    cha: 'Харизма',
    'attribute_saves.mig': 'Спасбросок Мощи',
    'attribute_saves.agi': 'Спасбросок Ловкости',
    'attribute_saves.int': 'Спасбросок Интеллекта',
    'attribute_saves.cha': 'Спасбросок Харизмы',
    pd_base: 'Точечная защита',
    ad_base: 'Площадная защита',
    initiative: 'Инициатива',
    'speeds.ground': 'Скорость',
    'speeds.swim': 'Скорость плавания',
    'speeds.climb': 'Скорость лазания',
    'speeds.flight': 'Скорость полёта',
    'speeds.glide': 'Скорость планирования',
    attack: 'Атака',
    damage: 'Урон',
    max_stamina_points: 'Очки выносливости',
    max_mana_points: 'Очки маны',
    maneuver_points: 'Очки манёвров',
    max_health: 'Очки здоровья',
    spells: 'Количество заклинаний'
  },
  es: {
    mig: 'Poderío',
    agi: 'Agilidad',
    int: 'Inteligencia',
    cha: 'Carisma',
    'attribute_saves.mig': 'Salvación de Poderío',
    'attribute_saves.agi': 'Salvación de Agilidad',
    'attribute_saves.int': 'Salvación de Inteligencia',
    'attribute_saves.cha': 'Salvación de Carisma',
    pd_base: 'Defensa de precisión',
    ad_base: 'Defensa de área',
    initiative: 'Iniciativa',
    'speeds.ground': 'Velocidad',
    'speeds.swim': 'Velocidad de nado',
    'speeds.climb': 'Velocidad de trepar',
    'speeds.flight': 'Velocidad de vuelo',
    'speeds.glide': 'Velocidad de planeo',
    attack: 'Ataque',
    damage: 'Daño',
    max_stamina_points: 'Puntos máximos de aguante',
    max_mana_points: 'Puntos máximos de maná',
    maneuver_points: 'Puntos de maniobra',
    max_health: 'Puntos de salud',
    spells: 'Cantidad de conjuros'
  }
};

export const Dc20 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Dc20General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: Dc20Resources, config: { maxAdvantage: 10, rangeUnit: 'squares' } } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'equipment', label: i18n().equipment, component: Dc20Equipment, props: { mapping: MAPPING } },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['mig', 'agi', 'int', 'cha', 'prime', 'level', 'combat_mastery', 'no_armor']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
