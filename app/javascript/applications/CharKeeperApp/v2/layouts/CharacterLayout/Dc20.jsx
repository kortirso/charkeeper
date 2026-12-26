import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import { Character, Dc20CombatSummary, Dc20Equipment, Dc20General, Dc20Leveling, Dc20Spells, Dc20Summons, Dc20WildForms } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    spells: 'Spells',
    wildForms: 'Wild Forms',
    summons: 'Summons',
    weaponTraining: 'Weapon training is required to use weapon enhancements.',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    spells: 'Заклинания',
    wildForms: 'Дикая форма',
    summons: 'Прислужники',
    weaponTraining: 'Для улучшений этого оружия требуется владение оружием.',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    spells: 'Conjuros',
    wildForms: 'Forma salvaje',
    summons: 'Invocaciones',
    weaponTraining: 'Las mejoras de esta arma requieren entrenamiento.',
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
    'save_advantages.mig': 'Advantage on Might saves',
    'save_advantages.agi': 'Advantage on Agility saves',
    'save_advantages.int': 'Advantage on Intelligence saves',
    'save_advantages.cha': 'Advantage on Charisma saves',
    'save_advantages.death': 'Advantage on death saves',
    'health.death_threshold': 'Death threshold',
    speed_modifier: 'All speeds',
    pd_base: 'Precision defense',
    ad_base: 'Area defense',
    starting_movement: 'Starting movement',
    'speeds.ground': 'Speed',
    'speeds.swim': 'Swim speed',
    'speeds.climb': 'Climb speed',
    'speeds.flight': 'Flight speed',
    'speeds.glide': 'Glide speed',
    attack: 'Attack',
    damage: 'Damage',
    melee_damage: 'Melee damage',
    jump: 'Jump distance',
    spell_attack: 'Spell attack',
    spell_check: 'Spell check',
    max_stamina_points: 'Max stamina points',
    max_mana_points: 'Max mana points',
    mana_spend_limit: 'Mana spend limit',
    stamina_spend_limit: 'Stamina spend limit',
    death_save_bonus: 'Death save',
    maneuver_points: 'Maneuver points',
    max_health: 'Health points',
    spells: 'Spells amount'
  },
  ru: {
    mig: 'Мощь',
    agi: 'Ловкость',
    int: 'Интеллект',
    cha: 'Харизма',
    'attribute_saves.mig': 'Спас мощи',
    'attribute_saves.agi': 'Спас ловкости',
    'attribute_saves.int': 'Спас интеллекта',
    'attribute_saves.cha': 'Спас харизмы',
    'save_advantages.mig': 'Преимущество на спасброски мощи',
    'save_advantages.agi': 'Преимущество на спасброски ловкости',
    'save_advantages.int': 'Преимущество на спасброски интеллекта',
    'save_advantages.cha': 'Преимущество на спасброски харизмы',
    'save_advantages.death': 'Преимущество на спасброски смерти',
    'health.death_threshold': 'Порог смерти',
    speed_modifier: 'Все скорости',
    pd_base: 'Точечная защита',
    ad_base: 'Площадная защита',
    starting_movement: 'Стартовое движение',
    'speeds.ground': 'Скорость',
    'speeds.swim': 'Скорость плавания',
    'speeds.climb': 'Скорость лазания',
    'speeds.flight': 'Скорость полёта',
    'speeds.glide': 'Скорость планирования',
    attack: 'Атака',
    damage: 'Урон',
    melee_damage: 'Урон в ближнем бою',
    jump: 'Дальность прыжка',
    spell_attack: 'Атака заклинанием',
    spell_check: 'Проверка заклинания',
    max_stamina_points: 'Очки выносливости',
    max_mana_points: 'Очки маны',
    mana_spend_limit: 'Предел расхода маны',
    stamina_spend_limit: 'Предел расхода выносливости',
    death_save_bonus: 'Спасбросок смерти',
    maneuver_points: 'Очки приёмов',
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
    'save_advantages.mig': 'Ventaja en salvaciones de Poderío',
    'save_advantages.agi': 'Ventaja en salvaciones de Agilidad',
    'save_advantages.int': 'Ventaja en salvaciones de Inteligencia',
    'save_advantages.cha': 'Ventaja en salvaciones de Carisma',
    'save_advantages.death': 'Ventaja en salvaciones de muerte',
    'health.death_threshold': 'Umbral de muerte',
    speed_modifier: 'Todas las velocidades',
    pd_base: 'Defensa de precisión',
    ad_base: 'Defensa de área',
    starting_movement: 'Movimiento inicial',
    'speeds.ground': 'Velocidad',
    'speeds.swim': 'Velocidad de nado',
    'speeds.climb': 'Velocidad de trepar',
    'speeds.flight': 'Velocidad de vuelo',
    'speeds.glide': 'Velocidad de planeo',
    attack: 'Ataque',
    damage: 'Daño',
    melee_damage: 'Daño cuerpo a cuerpo',
    jump: 'Distancia de salto',
    spell_attack: 'Ataque de conjuro',
    spell_check: 'Prueba de conjuro',
    max_stamina_points: 'Puntos máximos de aguante',
    max_mana_points: 'Puntos máximos de maná',
    mana_spend_limit: 'Límite de gasto de maná',
    stamina_spend_limit: 'Límite de gasto de aguante',
    death_save_bonus: 'Salvación de muerte',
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
    { id: 'combat', label: i18n().combat, component: Combat, props: {
      summary: Dc20CombatSummary,
      mapping: MAPPING,
      config: { maxAdvantage: 10, rangeUnit: 'squares' },
      attackNotice: (attack) => attack.weapon_untrained ? i18n().weaponTraining : undefined
    } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'spells', label: i18n().spells, component: Dc20Spells, when: (character) => character?.mana_points?.max > 0 || character?.spells > 0 },
    { id: 'equipment', label: i18n().equipment, component: Dc20Equipment, props: { mapping: MAPPING } },
    { id: 'wildForms', label: i18n().wildForms, component: Dc20WildForms, when: (character) => character?.wild_form_available },
    { id: 'summons', label: i18n().summons, component: Dc20Summons },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['mig', 'agi', 'int', 'cha', 'prime', 'level', 'combat_mastery', 'no_armor']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} levelingComponent={Dc20Leveling} onCharacterUpdated={props.onCharacterUpdated} />;
};
