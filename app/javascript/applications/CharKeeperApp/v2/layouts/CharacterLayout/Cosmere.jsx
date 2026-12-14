import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import {
  Character, CosmereEquipment, CosmereGeneral, CosmereGoals, CosmereLeveling, CosmereResources
} from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    goals: 'Goals',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    goals: 'Цели',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    goals: 'Metas',
    notes: 'Notas'
  }
};

const MAPPING = {
  en: {
    str: 'Strength',
    spd: 'Speed',
    int: 'Intellect',
    wil: 'Willpower',
    awa: 'Awareness',
    pre: 'Presence',
    'defense.physical': 'Physical defense',
    'defense.cognitive': 'Cognitive defense',
    'defense.spiritual': 'Spiritual defense',
    deflect: 'Deflect',
    health_max: 'Health',
    focus_max: 'Focus',
    investiture_max: 'Investiture',
    movement: 'Movement',
    attack: 'Attack',
    melee_attacks: 'Melee attacks',
    range_attacks: 'Range attacks',
    damage: 'Damage',
    melee_damage: 'Melee damage',
    range_damage: 'Range damage'
  },
  ru: {
    str: 'Сила',
    spd: 'Скорость',
    int: 'Интеллект',
    wil: 'Воля',
    awa: 'Восприятие',
    pre: 'Харизма',
    'defense.physical': 'Физическая защита',
    'defense.cognitive': 'Когнитивная защита',
    'defense.spiritual': 'Духовная защита',
    deflect: 'Отражение',
    health_max: 'Здоровье',
    focus_max: 'Фокус',
    investiture_max: 'Инвеститура',
    movement: 'Скорость',
    attack: 'Атака',
    melee_attacks: 'Рукопашные атаки',
    range_attacks: 'Дистанционные атаки',
    damage: 'Урон',
    melee_damage: 'Рукопашный урон',
    range_damage: 'Дистанционный урон'
  },
  es: {
    str: 'Fuerza',
    spd: 'Velocidad',
    int: 'Intelecto',
    wil: 'Voluntad',
    awa: 'Percepción',
    pre: 'Presencia',
    'defense.physical': 'Defensa física',
    'defense.cognitive': 'Defensa cognitiva',
    'defense.spiritual': 'Defensa espiritual',
    deflect: 'Desvío',
    health_max: 'Salud',
    focus_max: 'Concentración',
    investiture_max: 'Investidura',
    movement: 'Movimiento',
    attack: 'Ataque',
    melee_attacks: 'Ataques cuerpo a cuerpo',
    range_attacks: 'Ataques a distancia',
    damage: 'Daño',
    melee_damage: 'Daño cuerpo a cuerpo',
    range_damage: 'Daño a distancia'
  }
};

export const Cosmere = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: CosmereGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: CosmereResources, config: { rangeUnit: 'feet' } } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'equipment', label: i18n().equipment, component: CosmereEquipment, props: { mapping: MAPPING } },
    { id: 'goals', label: i18n().goals, component: CosmereGoals },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['str', 'spd', 'int', 'wil', 'awa', 'pre', 'level', 'tier']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return (
    <Character
      character={props.character}
      levelingComponent={CosmereLeveling}
      tabs={tabs()}
      onCharacterUpdated={props.onCharacterUpdated}
    />
  );
};
